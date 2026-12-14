import { sql } from "drizzle-orm";
import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const timestamps = {
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
};

export const adminAccounts = sqliteTable("admin_accounts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["SUPER_ADMIN", "ADMIN"] }).notNull().default("ADMIN"),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  sessionVersion: integer("session_version").notNull().default(1),
  ...timestamps,
});

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  name: text("name"),
  role: text("role", { enum: ["SUPER_ADMIN", "ADMIN", "EDITOR"] }).notNull().default("ADMIN"),
  ...timestamps,
});

export const gmailConnection = sqliteTable("gmail_connection", {
  id: integer("id").primaryKey(),
  config: text("config").notNull(),
  revision: text("revision").notNull(),
  refreshToken: text("refresh_token"),
  email: text("email"),
  connectedAt: text("connected_at"),
});
export const gmailOAuthStates = sqliteTable("gmail_oauth_states", {
  stateHash: text("state_hash").primaryKey(),
  verifier: text("verifier").notNull(),
  revision: text("revision").notNull(),
  expiresAt: integer("expires_at").notNull(),
});

export const appointmentDeliveries = sqliteTable("appointment_deliveries", {
  id: text("id").primaryKey(),
  leadId: integer("lead_id").notNull().references(() => leads.id, { onDelete: "cascade" }),
  recipient: text("recipient").notNull(),
  details: text("details").notNull(),
  status: text("status").notNull(),
  messageId: text("message_id"),
  sentAt: text("sent_at"),
  createdAt: text("created_at").notNull(),
}, table => [index("appointment_delivery_lead_idx").on(table.leadId, table.createdAt)]);

export const siteVisits = sqliteTable("site_visits", {
  id: text("id").primaryKey(),
  leadId: integer("lead_id").unique().references(() => leads.id, {onDelete:"cascade"}),
  projectId: integer("project_id").notNull().references(() => projects.id, {onDelete:"cascade"}),
  date: text("date").notNull(),
  time: text("time").notNull(),
  status: text("status").notNull().default("PENDING"),
  createdAt: text("created_at").notNull(),
}, t => [uniqueIndex("site_visit_active_slot").on(t.projectId,t.date,t.time).where(sql`status IN ('PENDING','CONFIRMED')`)]);

export const projects = sqliteTable("projects", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  shortDescription: text("short_description").notNull().default(""),
  description: text("description").notNull().default(""),
  location: text("location").notNull(),
  latitude: real("latitude"),
  longitude: real("longitude"),
  startingPrice: integer("starting_price").notNull().default(0),
  propertyType: text("property_type").notNull().default("Residence"),
  projectStatus: text("project_status", { enum: ["COMING_SOON", "UNDER_CONSTRUCTION", "DELIVERED"] }).notNull().default("UNDER_CONSTRUCTION"),
  coverImage: text("cover_image"),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  published: integer("published", { mode: "boolean" }).notNull().default(false),
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
  ...timestamps,
}, (table) => [index("projects_location_idx").on(table.location), index("projects_published_idx").on(table.published), index("projects_status_idx").on(table.projectStatus)]);

export const units = sqliteTable("units", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  unitNumber: text("unit_number").notNull(),
  type: text("type").notNull(),
  floor: text("floor").notNull(),
  surface: real("surface").notNull(),
  interiorSurface: real("interior_surface"),
  terraceSurface: real("terrace_surface"),
  bedrooms: integer("bedrooms").notNull().default(0),
  bathrooms: integer("bathrooms").notNull().default(0),
  price: integer("price").notNull(),
  floorPlan: text("floor_plan"),
  tourUrl: text("tour_url"),
  tourTemplateId: integer("tour_template_id"),
  modelNode: text("model_node"),
  status: text("status", { enum: ["AVAILABLE", "RESERVED", "SOLD"] }).notNull().default("AVAILABLE"),
  ...timestamps,
}, (table) => [index("units_project_idx").on(table.projectId), index("units_status_idx").on(table.status), uniqueIndex("units_project_number_idx").on(table.projectId, table.unitNumber)]);

export const projectMedia = sqliteTable("project_media", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  kind: text("kind", { enum: ["IMAGE", "VIDEO", "PLAN_2D", "PLAN_3D", "DOCUMENT"] }).notNull(),
  url: text("url").notNull(),
  title: text("title").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
}, (table) => [index("media_project_idx").on(table.projectId, table.kind)]);

export const amenities = sqliteTable("amenities", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  icon: text("icon"),
});

export const projectAmenities = sqliteTable("project_amenities", {
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  amenityId: integer("amenity_id").notNull().references(() => amenities.id, { onDelete: "cascade" }),
}, (table) => [uniqueIndex("project_amenity_unique_idx").on(table.projectId, table.amenityId)]);

export const tours = sqliteTable("tours_360", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  name: text("name").notNull().default("Virtual Tour"),
  published: integer("published", { mode: "boolean" }).notNull().default(false),
  ...timestamps,
}, (table) => [index("tours_project_idx").on(table.projectId)]);

export const scenes = sqliteTable("scenes_360", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  tourId: integer("tour_id").notNull().references(() => tours.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  panoramaUrl: text("panorama_url").notNull(),
  initialYaw: real("initial_yaw").notNull().default(0),
  initialPitch: real("initial_pitch").notNull().default(0),
  initialFov: real("initial_fov").notNull().default(75),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
}, (table) => [index("scenes_tour_idx").on(table.tourId, table.sortOrder)]);

export const hotspots = sqliteTable("hotspots_360", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sceneId: integer("scene_id").notNull().references(() => scenes.id, { onDelete: "cascade" }),
  targetSceneId: integer("target_scene_id").references(() => scenes.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  yaw: real("yaw").notNull().default(0),
  pitch: real("pitch").notNull().default(0),
  kind: text("kind", { enum: ["SCENE", "INFO"] }).notNull().default("SCENE"),
  ...timestamps,
}, (table) => [index("hotspots_scene_idx").on(table.sceneId)]);

export const leads = sqliteTable("leads", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "set null" }),
  unitId: integer("unit_id").references(() => units.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  message: text("message").notNull().default(""),
  status: text("status", { enum: ["NEW", "CONTACTED", "QUALIFIED", "CLOSED"] }).notNull().default("NEW"),
  ...timestamps,
}, (table) => [index("leads_status_idx").on(table.status, table.createdAt), index("leads_project_idx").on(table.projectId)]);

export const knowledgeBase = sqliteTable("knowledge_base", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  category: text("category").notNull().default("General"),
  content: text("content").notNull(),
  published: integer("published", { mode: "boolean" }).notNull().default(true),
  ...timestamps,
}, (table) => [
  index("knowledge_published_idx").on(table.published, table.updatedAt),
  index("knowledge_category_idx").on(table.category),
]);

export const unitTourTemplates = sqliteTable("unit_tour_templates", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  templateKey: text("template_key"),
  rooms: text("rooms").notNull().default("[]"),
}, table => [uniqueIndex("unit_tour_template_key").on(table.projectId, table.templateKey)]);

export const adminLoginAttempts = sqliteTable("admin_login_attempts", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: integer("reset_at").notNull(),
}, table => [index("admin_login_attempts_expiry").on(table.resetAt)]);

export const publicRequestLimits = sqliteTable("public_request_limits", {
 key: text("key").primaryKey(), count: integer("count").notNull(), resetAt: integer("reset_at").notNull(),
}, table => [index("public_request_limits_expiry").on(table.resetAt)]);

// Durable one-time content imports; separate from schema migrations.
export const contentImports = sqliteTable("content_imports", {
  key: text("key").primaryKey(),
});
