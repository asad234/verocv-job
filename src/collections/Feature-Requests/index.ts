// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/collections/FeatureRequests.ts   (NEW)
// Feature requests sent from the dashboards (POST /api/submit-feature-request).
// Saved here + emailed to VeroCV and the sales team (Resend) — replaces ClickUp.
// The sales team reviews them in Sales team → Feature requests: status, priority,
// internal notes and a conversation with the person who asked (emailed to them).
// Add it to the `collections` list in payload.config.ts.
// ══════════════════════════════════════════════════════════════════════

import type { CollectionConfig } from 'payload'

const isStaff = (user: any) => user?.roles === 'admin' || user?.roles === 'sales-team'

export const FEATURE_REQUEST_STATUSES = [
  'new',
  'reviewing',
  'planned',
  'in_progress',
  'done',
  'declined',
] as const
export const FEATURE_REQUEST_PRIORITIES = ['low', 'normal', 'high'] as const

const FeatureRequests: CollectionConfig = {
  slug: 'feature-requests',
  admin: {
    useAsTitle: 'featureName',
    defaultColumns: [
      'featureName',
      'companyName',
      'submitterName',
      'status',
      'priority',
      'createdAt',
    ],
  },
  access: {
    // Created by POST /api/submit-feature-request (server, overrideAccess).
    create: ({ req: { user } }) => user?.roles === 'admin',
    read: ({ req: { user } }) => isStaff(user),
    update: ({ req: { user } }) => isStaff(user),
    delete: ({ req: { user } }) => user?.roles === 'admin',
  },
  fields: [
    { name: 'featureName', label: 'Feature', type: 'text', required: true },
    { name: 'featureDescription', label: 'Description', type: 'textarea', required: true },
    { name: 'experienceRating', label: 'Experience rating (1–5)', type: 'text' },
    { name: 'contactInfo', label: 'Contact info (from the form)', type: 'text' },

    // Who sent it (filled in by the server from the login)
    {
      name: 'submittedBy',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar' },
    },
    { name: 'submitterName', type: 'text' },
    { name: 'submitterEmail', type: 'email' },
    { name: 'submitterRole', type: 'text' },
    { name: 'companyName', type: 'text' },

    // Sales-team handling
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      options: [
        { label: 'New', value: 'new' },
        { label: 'Reviewing', value: 'reviewing' },
        { label: 'Planned', value: 'planned' },
        { label: 'In progress', value: 'in_progress' },
        { label: 'Done', value: 'done' },
        { label: 'Declined', value: 'declined' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'priority',
      type: 'select',
      defaultValue: 'normal',
      options: [
        { label: 'Low', value: 'low' },
        { label: 'Normal', value: 'normal' },
        { label: 'High', value: 'high' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'assignedTo',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar' },
    },
    { name: 'internalNotes', type: 'textarea' },
    {
      // The conversation with the person who asked. `emailed` = sent to them by email;
      // otherwise it's an internal comment only the sales team sees.
      name: 'messages',
      type: 'array',
      fields: [
        { name: 'author', type: 'relationship', relationTo: 'users' },
        { name: 'authorName', type: 'text' },
        { name: 'body', type: 'textarea', required: true },
        { name: 'emailed', type: 'checkbox', defaultValue: false },
        { name: 'sentAt', type: 'date' },
      ],
    },
  ],
  timestamps: true,
}

export default FeatureRequests
