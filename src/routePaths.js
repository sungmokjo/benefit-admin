import { PERMISSION } from './auth/roles.js'

const { edit, viewReference } = PERMISSION

export const ROUTE_PERMISSIONS = {
  '/inquiries': edit,
  '/inquiries/:inquiryId': edit,
  '/privacy-requests': edit,
  '/privacy-requests/:requestId': edit,
  '/reference-values': viewReference,
  '/reference-values/new': edit,
  '/reference-values/median-income': viewReference,
  '/reference-values/:referenceId': viewReference,
  '/legal-documents': edit,
  '/legal-documents/new': edit,
  '/legal-documents/:type': edit,
  '/policies': edit,
  '/policies/:policyId/documents': edit,
  '/policies/:policyId/application-steps': edit,
  '/collection': edit,
}
