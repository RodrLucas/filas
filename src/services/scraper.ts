import { db } from '../db/index.js';
import { requirements, posts, media } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { faker } from '@faker-js/faker';
import { v4 as uuidv4 } from 'uuid';
import { enqueueMedia } from '../queues/producer.js';

export async function runScraper() {
  const activeRequirements = await db
    .select()
    .from(requirements)
    .where(eq(requirements.is_active, true));

  if (activeRequirements.length === 0) {
    return { postsCreated: 0, mediaEnqueued: 0 };
  }

  let totalPostsCreated = 0;
  let totalMediaEnqueued = 0;

  for (const requirement of activeRequirements) {
    console.log(`${requirement.platform} (${requirement.keywords})`);
    
    const postsCount = faker.number.int({ min: 3, max: 5 });
    
    for (let i = 0; i < postsCount; i++) {
      const postData = {
        requirement_id: requirement.id,
        platform_id: uuidv4(),
        content: generateFakeContent(requirement.platform),
        author: faker.internet.userName(),
        status: 'pending'
      };

      const [createdPost] = await db.insert(posts).values(postData).returning();
      totalPostsCreated++;

      const mediaCount = faker.number.int({ min: 1, max: 3 });
      
      for (let j = 0; j < mediaCount; j++) {
        const mediaData = {
          post_id: createdPost.id,
          media_type: 'image',
          classification: null // Isso vai ser definido posteriormente
        };

        const [createdMedia] = await db.insert(media).values(mediaData).returning();
        totalMediaEnqueued++;

        await enqueueMedia({
          mediaId: createdMedia.id,
          postId: createdPost.id,
          requirementId: requirement.id,
          platform: requirement.platform
        });
      }
    }
  }
  
  return {
    postsCreated: totalPostsCreated,
    mediaEnqueued: totalMediaEnqueued,
    requirementsProcessed: activeRequirements.length
  };
}

// Criei essa função fake para gerar um conteúdo fictício
function generateFakeContent(platform: string): string {
  const templates = {
    instagram: [
      'Check out this amazing #{keyword}! 🔥 #tech #innovation',
      'Just discovered something incredible about #{keyword} 💡',
      'Can\'t believe how #{keyword} is changing everything! 🤯',
      'My thoughts on #{keyword} - what do you think? 🤔',
      'This #{keyword} is absolutely mind-blowing! ⚡'
    ],
    tiktok: [
      'POV: You just learned about #{keyword} 😱 #fyp #tech',
      'This #{keyword} hack changed my life! 💯',
      'Why #{keyword} is the future 🚀 #trending',
      'Quick tutorial on #{keyword} 👀 #learn',
      'The #{keyword} you didn\'t know you needed 🔥'
    ]
  };

  const template = templates[platform as keyof typeof templates] || templates.instagram;
  const randomTemplate = faker.helpers.arrayElement(template);
  const keywords = ['tecnologia', 'inovação', 'startup', 'coding', 'programming', 'tech'];
  const keyword = faker.helpers.arrayElement(keywords);
  
  return randomTemplate.replace('#{keyword}', keyword);
}
