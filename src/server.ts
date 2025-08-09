import { Elysia } from 'elysia';
import { db } from './db/index.js';
import { campaigns, requirements, posts, media } from './db/schema.js';
import { eq, and, desc } from 'drizzle-orm';
import { runScraper } from './services/scraper.js';

const app = new Elysia()
  .get('/', () => {
    return {
      message: '🚀 API de Filas MVP',
      version: '1.0.0',
      endpoints: {
        'POST /scrape': 'Dispara o scraping de posts',
        'GET /posts': 'Lista posts com filtros opcionais',
        'GET /campaigns': 'Lista campanhas',
        'GET /requirements': 'Lista requirements'
      }
    };
  })

  // Endpoint para disparar scraping
  .post('/scrape', async () => {
    try {
      console.log('🔄 Iniciando scraping...');
      const result = await runScraper();
      
      return {
        success: true,
        message: 'Scraping iniciado com sucesso',
        data: result
      };
    } catch (error) {
      console.error('❌ Erro no scraping:', error);
      return {
        success: false,
        message: 'Erro ao executar scraping',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    }
  })

  // Endpoint para listar posts com filtros
  .get('/posts', async ({ query }) => {
    try {
      const { campaign_id, status, limit = '50', offset = '0' } = query;
      
      // Construir query base
      let queryBuilder = db
        .select({
          id: posts.id,
          platform_id: posts.platform_id,
          content: posts.content,
          author: posts.author,
          status: posts.status,
          created_at: posts.created_at,
          requirement: {
            id: requirements.id,
            platform: requirements.platform,
            keywords: requirements.keywords,
            campaign: {
              id: campaigns.id,
              name: campaigns.name
            }
          },
          media: media
        })
        .from(posts)
        .leftJoin(requirements, eq(posts.requirement_id, requirements.id))
        .leftJoin(campaigns, eq(requirements.campaign_id, campaigns.id))
        .leftJoin(media, eq(posts.id, media.post_id))
        .orderBy(desc(posts.created_at));

      // Aplicar filtros
      const conditions = [];
      
      if (campaign_id) {
        conditions.push(eq(requirements.campaign_id, campaign_id));
      }
      
      if (status) {
        conditions.push(eq(posts.status, status));
      }

      if (conditions.length > 0) {
        queryBuilder = queryBuilder.where(and(...conditions));
      }

      // Aplicar paginação
      const limitNum = parseInt(limit);
      const offsetNum = parseInt(offset);
      queryBuilder = queryBuilder.limit(limitNum).offset(offsetNum);

      const results = await queryBuilder;

      // Agrupar posts com suas mídias
      const postsMap = new Map();
      
      results.forEach(row => {
        if (!postsMap.has(row.id)) {
          postsMap.set(row.id, {
            id: row.id,
            platform_id: row.platform_id,
            content: row.content,
            author: row.author,
            status: row.status,
            created_at: row.created_at,
            requirement: row.requirement,
            media: []
          });
        }
        
        if (row.media?.id) {
          postsMap.get(row.id).media.push(row.media);
        }
      });

      const postsList = Array.from(postsMap.values());

      // Calcular estatísticas
      const total = postsList.length;
      const approved = postsList.filter(post => 
        post.status === 'processed' && 
        post.media.length > 0 && 
        post.media.every(m => m.classification === 'safe')
      ).length;

      return {
        success: true,
        data: {
          posts: postsList,
          pagination: {
            total,
            approved,
            limit: limitNum,
            offset: offsetNum
          }
        }
      };

    } catch (error) {
      console.error('❌ Erro ao buscar posts:', error);
      return {
        success: false,
        message: 'Erro ao buscar posts',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    }
  })

  // Endpoint para listar campanhas
  .get('/campaigns', async () => {
    try {
      const campaignsList = await db.select().from(campaigns);
      return {
        success: true,
        data: campaignsList
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao buscar campanhas',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    }
  })

  // Endpoint para listar requirements
  .get('/requirements', async () => {
    try {
      const requirementsList = await db
        .select({
          id: requirements.id,
          platform: requirements.platform,
          keywords: requirements.keywords,
          is_active: requirements.is_active,
          campaign: {
            id: campaigns.id,
            name: campaigns.name
          }
        })
        .from(requirements)
        .leftJoin(campaigns, eq(requirements.campaign_id, campaigns.id));

      return {
        success: true,
        data: requirementsList
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao buscar requirements',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    }
  })

  .listen(3000);

console.log('🚀 Servidor rodando em http://localhost:3000');
