import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  // Organizations/Companies
  organizations: defineTable({
    name: v.string(),
    domain: v.string(),
    industry: v.optional(v.string()),
    employeeCount: v.optional(v.number()),
    settings: v.object({
      currency: v.string(),
      timezone: v.string(),
      alertThresholds: v.object({
        unusedDays: v.number(),
        renewalDays: v.number(),
        overusagePercent: v.number(),
      }),
    }),
  }).index("by_domain", ["domain"]),

  // User profiles with organization association
  userProfiles: defineTable({
    userId: v.id("users"),
    organizationId: v.id("organizations"),
    role: v.union(v.literal("admin"), v.literal("manager"), v.literal("viewer")),
    department: v.optional(v.string()),
    isActive: v.boolean(),
  }).index("by_user", ["userId"])
    .index("by_organization", ["organizationId"]),

  // Software licenses
  licenses: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    vendor: v.string(),
    category: v.string(), // "productivity", "development", "security", etc.
    licenseType: v.union(v.literal("per_user"), v.literal("per_device"), v.literal("enterprise")),
    totalSeats: v.number(),
    usedSeats: v.number(),
    costPerSeat: v.number(),
    totalCost: v.number(),
    billingCycle: v.union(v.literal("monthly"), v.literal("annual")),
    purchaseDate: v.number(),
    renewalDate: v.number(),
    status: v.union(v.literal("active"), v.literal("expired"), v.literal("cancelled")),
    integrationId: v.optional(v.string()), // External system ID
    metadata: v.optional(v.object({
      description: v.optional(v.string()),
      contractUrl: v.optional(v.string()),
      supportContact: v.optional(v.string()),
    })),
  }).index("by_organization", ["organizationId"])
    .index("by_vendor", ["vendor"])
    .index("by_renewal_date", ["renewalDate"])
    .index("by_status", ["status"]),

  // License usage tracking
  licenseUsage: defineTable({
    licenseId: v.id("licenses"),
    userId: v.optional(v.string()), // External user ID from integrated system
    userEmail: v.optional(v.string()),
    userName: v.optional(v.string()),
    department: v.optional(v.string()),
    lastActiveDate: v.number(),
    usageFrequency: v.union(v.literal("daily"), v.literal("weekly"), v.literal("monthly"), v.literal("rarely")),
    isActive: v.boolean(),
    assignedDate: v.number(),
  }).index("by_license", ["licenseId"])
    .index("by_last_active", ["lastActiveDate"])
    .index("by_user_email", ["userEmail"]),

  // AI insights and recommendations
  aiInsights: defineTable({
    organizationId: v.id("organizations"),
    licenseId: v.optional(v.id("licenses")),
    type: v.union(
      v.literal("unused_license"),
      v.literal("duplicate_license"),
      v.literal("cost_optimization"),
      v.literal("renewal_risk"),
      v.literal("overusage")
    ),
    severity: v.union(v.literal("low"), v.literal("medium"), v.literal("high"), v.literal("critical")),
    title: v.string(),
    description: v.string(),
    potentialSavings: v.optional(v.number()),
    confidence: v.number(), // 0-100
    status: v.union(v.literal("new"), v.literal("acknowledged"), v.literal("resolved"), v.literal("dismissed")),
    metadata: v.optional(v.object({
      unusedDays: v.optional(v.number()),
      affectedUsers: v.optional(v.array(v.string())),
      recommendedAction: v.optional(v.string()),
    })),
  }).index("by_organization", ["organizationId"])
    .index("by_type", ["type"])
    .index("by_severity", ["severity"])
    .index("by_status", ["status"]),

  // Integration configurations
  integrations: defineTable({
    organizationId: v.id("organizations"),
    type: v.union(
      v.literal("slack"),
      v.literal("teams"),
      v.literal("google_workspace"),
      v.literal("microsoft_365"),
      v.literal("bamboohr"),
      v.literal("quickbooks"),
      v.literal("salesforce"),
      v.literal("jira")
    ),
    name: v.string(),
    isActive: v.boolean(),
    config: v.object({
      apiKey: v.optional(v.string()),
      webhookUrl: v.optional(v.string()),
      syncFrequency: v.string(), // "hourly", "daily", "weekly"
      lastSync: v.optional(v.number()),
    }),
    metadata: v.optional(v.object({
      connectedUsers: v.optional(v.number()),
      syncErrors: v.optional(v.array(v.string())),
    })),
  }).index("by_organization", ["organizationId"])
    .index("by_type", ["type"]),

  // Compliance alerts and notifications
  alerts: defineTable({
    organizationId: v.id("organizations"),
    licenseId: v.optional(v.id("licenses")),
    type: v.union(
      v.literal("renewal_due"),
      v.literal("overusage"),
      v.literal("compliance_risk"),
      v.literal("cost_spike"),
      v.literal("integration_error")
    ),
    severity: v.union(v.literal("info"), v.literal("warning"), v.literal("error"), v.literal("critical")),
    title: v.string(),
    message: v.string(),
    isRead: v.boolean(),
    actionRequired: v.boolean(),
    dueDate: v.optional(v.number()),
    metadata: v.optional(v.object({
      affectedLicenses: v.optional(v.array(v.id("licenses"))),
      estimatedImpact: v.optional(v.string()),
    })),
  }).index("by_organization", ["organizationId"])
    .index("by_type", ["type"])
    .index("by_severity", ["severity"])
    .index("by_read_status", ["isRead"]),

  // Reports and analytics
  reports: defineTable({
    organizationId: v.id("organizations"),
    name: v.string(),
    type: v.union(v.literal("usage"), v.literal("savings"), v.literal("renewals"), v.literal("compliance")),
    format: v.union(v.literal("pdf"), v.literal("excel"), v.literal("csv")),
    dateRange: v.object({
      start: v.number(),
      end: v.number(),
    }),
    data: v.object({
      totalLicenses: v.number(),
      totalCost: v.number(),
      potentialSavings: v.number(),
      utilizationRate: v.number(),
      insights: v.array(v.string()),
    }),
    fileUrl: v.optional(v.string()),
    generatedBy: v.id("users"),
    isScheduled: v.boolean(),
    scheduleFrequency: v.optional(v.string()),
  }).index("by_organization", ["organizationId"])
    .index("by_type", ["type"])
    .index("by_generated_by", ["generatedBy"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
