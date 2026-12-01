// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/utils/server/contractEmployer.ts   (NEW — server only)
// The "Employer" block of a contract (PersonalInfoDialog), taken from the settings:
//   companyName, orgNumber, companyAddress → the business admin's Settings → Company
//   contactPerson                          → whoever writes the contract:
//        the business admin (contracts for managers) or the manager (contracts for employees)
// ══════════════════════════════════════════════════════════════════════

export interface ContractEmployer {
  companyName: string
  orgNumber: string
  companyAddress: string
  contactPerson: string
}

const s = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const relId = (v: any) => (v == null || v === '' ? null : typeof v === 'object' ? v.id : v)

async function findOne(payload: any, collection: string, userId: number | string) {
  const { docs } = await payload.find({
    collection,
    where: { user: { equals: userId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return (docs as any[])[0] ?? null
}

const fullName = (info: any, user: any) =>
  [s(info?.firstName), s(info?.lastName)].filter(Boolean).join(' ') || s(user?.name)

/** The business admin's company + the admin as contact person. */
export async function employerForAdmin(
  payload: any,
  adminId: number | string,
): Promise<ContractEmployer> {
  const [user, info] = await Promise.all([
    payload
      .findByID({ collection: 'users', id: adminId, depth: 0, overrideAccess: true })
      .catch(() => null),
    findOne(payload, 'business-admin-info', adminId),
  ])
  const c = info?.company ?? {}
  return {
    companyName: s(c.companyName),
    orgNumber: s(c.orgNumber),
    companyAddress: s(c.companyAddress),
    contactPerson: fullName(info, user),
  }
}

/** The company of the business admin who created this manager + the manager as contact person. */
export async function employerForManager(
  payload: any,
  managerId: number | string,
): Promise<ContractEmployer> {
  const [manager, managerInfo] = await Promise.all([
    payload
      .findByID({ collection: 'users', id: managerId, depth: 0, overrideAccess: true })
      .catch(() => null),
    findOne(payload, 'manager-info', managerId),
  ])
  const adminId = relId(manager?.createdBy)
  const company = adminId
    ? await employerForAdmin(payload, adminId)
    : { companyName: '', orgNumber: '', companyAddress: '', contactPerson: '' }
  return {
    ...company,
    // No admin company name yet → the company name from the manager's own settings, if any.
    companyName: company.companyName || s(managerInfo?.department?.companyName),
    contactPerson: fullName(managerInfo, manager),
  }
}
