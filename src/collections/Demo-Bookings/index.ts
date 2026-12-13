// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/collections/DemoBookings.ts   (NEW)
// Every "Book a demo" request from /companies/book-demo is saved here
// (as well as emailed). The sales team works through them in
// Sales team → Demo bookings: status, notes, who handled it.
// Add it to the `collections` list in payload.config.ts.
// ══════════════════════════════════════════════════════════════════════

import type { CollectionConfig } from 'payload'

const isStaff = (user: any) => user?.roles === 'admin' || user?.roles === 'sales-team'

export const DEMO_BOOKING_STATUSES = ['new', 'contacted', 'meeting_booked', 'won', 'lost'] as const

const DemoBookings: CollectionConfig = {
  slug: 'demo-bookings',
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['firstName', 'lastName', 'email', 'role', 'status', 'createdAt'],
  },
  access: {
    // Created by POST /api/book-demo (server, overrideAccess) — not directly by visitors.
    create: ({ req: { user } }) => user?.roles === 'admin',
    read: ({ req: { user } }) => isStaff(user),
    update: ({ req: { user } }) => isStaff(user),
    delete: ({ req: { user } }) => user?.roles === 'admin',
  },
  fields: [
    { name: 'firstName', type: 'text', required: true },
    { name: 'lastName', type: 'text', required: true },
    { name: 'email', type: 'email', required: true },
    { name: 'phone', type: 'text' },
    { name: 'role', label: 'Role / title', type: 'text' },
    {
      name: 'language',
      type: 'select',
      options: [
        { label: 'Svenska', value: 'sv' },
        { label: 'English', value: 'en' },
      ],
      defaultValue: 'sv',
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      options: [
        { label: 'New', value: 'new' },
        { label: 'Contacted', value: 'contacted' },
        { label: 'Meeting booked', value: 'meeting_booked' },
        { label: 'Customer (won)', value: 'won' },
        { label: 'Not interested (lost)', value: 'lost' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'notes', label: 'Internal notes', type: 'textarea' },
    {
      name: 'handledBy',
      label: 'Handled by',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar' },
    },
    {
      name: 'companyAdmin',
      label: 'Company admin account',
      type: 'relationship',
      relationTo: 'users',
      admin: {
        position: 'sidebar',
        description: 'Set when the sales team created an account from this booking.',
      },
    },
  ],
  timestamps: true,
}

export default DemoBookings
