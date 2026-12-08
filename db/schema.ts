import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core';
export const studios=sqliteTable('studios',{owner:text('owner').primaryKey(),data:text('data').notNull(),version:integer('version').notNull().default(0)});
export const bookingShops=sqliteTable('booking_shops',{slug:text('slug').primaryKey(),owner:text('owner').notNull().unique()});
export const bookingSessions=sqliteTable('booking_sessions',{hash:text('hash').primaryKey(),owner:text('owner').notNull(),expires:integer('expires').notNull()});
export const publicLimits=sqliteTable('public_limits',{key:text('key').primaryKey(),expires:integer('expires').notNull(),count:integer('count').notNull()});
