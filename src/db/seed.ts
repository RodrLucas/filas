import { db, closeConnection } from './index.js';
import { campaigns, requirements } from './schema.js';
import { faker } from '@faker-js/faker';

async function seed() {
  try {
    console.log('Iniciando seed do banco de dados...');

    // await db.delete(media);
    // await db.delete(posts);
    // await db.delete(requirements);
    // await db.delete(campaigns);

    const [campaign] = await db.insert(campaigns).values({
      name: 'Campanha de Monitoramento Social',
      description: 'Monitoramento de posts em redes sociais para análise de sentimento',
      is_active: true,
    }).returning();

    console.log('Campanha criada:', campaign.name);

    const requirementsData = [
      {
        campaign_id: campaign.id,
        platform: 'instagram',
        keywords: 'tecnologia, inovação, startup',
        is_active: true,
      },
      {
        campaign_id: campaign.id,
        platform: 'tiktok',
        keywords: 'tech, coding, programming',
        is_active: true,
      },
    ];

    const createdRequirements = await db.insert(requirements).values(requirementsData).returning();

    createdRequirements.forEach(req => {
      console.log(`  - ${req.platform}: ${req.keywords}`);
    });

    console.log('Seed concluído com sucesso!');

  } catch (error) {
    console.error('Erro durante o seed:', error);
    process.exit(1);
  } finally {
    await closeConnection();
  }
}

if (import.meta.main) {
  seed();
}
