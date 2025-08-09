import { pgTable, text, timestamp, uuid, integer, boolean } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const campaigns = pgTable('campaigns', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  description: text('description'),
  is_active: boolean('is_active').default(true),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow(),
});

export const requirements = pgTable('requirements', {
  id: uuid('id').primaryKey().defaultRandom(),
  campaign_id: uuid('campaign_id').references(() => campaigns.id).notNull(),
  platform: text('platform').notNull(),
  keywords: text('keywords'),
  is_active: boolean('is_active').default(true),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow(),
});

export const posts = pgTable('posts', {
  id: uuid('id').primaryKey().defaultRandom(),
  requirement_id: uuid('requirement_id').references(() => requirements.id).notNull(),
  platform_id: text('platform_id').notNull(),
  content: text('content'),
  author: text('author'),
  status: text('status').default('pending'),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow(),
});

export const media = pgTable('media', {
  id: uuid('id').primaryKey().defaultRandom(),
  post_id: uuid('post_id').references(() => posts.id).notNull(),
  file_path: text('file_path'),
  classification: text('classification'),
  media_type: text('media_type').default('image'),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow(),
});

export const campaignsRelations = relations(campaigns, ({ many }) => ({
  requirements: many(requirements),
}));

export const requirementsRelations = relations(requirements, ({ one, many }) => ({
  campaign: one(campaigns, {
    fields: [requirements.campaign_id],
    references: [campaigns.id],
  }),
  posts: many(posts),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
  requirement: one(requirements, {
    fields: [posts.requirement_id],
    references: [requirements.id],
  }),
  media: many(media),
}));

export const mediaRelations = relations(media, ({ one }) => ({
  post: one(posts, {
    fields: [media.post_id],
    references: [posts.id],
  }),
}));
