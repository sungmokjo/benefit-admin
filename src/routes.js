import CollectionPage from './pages/collection/CollectionPage.jsx'
import InquiryDetailPage from './pages/inquiries/InquiryDetailPage.jsx'
import InquiryListPage from './pages/inquiries/InquiryListPage.jsx'
import LegalDetailPage from './pages/legal/LegalDetailPage.jsx'
import LegalListPage from './pages/legal/LegalListPage.jsx'
import LegalNewPage from './pages/legal/LegalNewPage.jsx'
import ApplicationStepsPage from './pages/policies/ApplicationStepsPage.jsx'
import PolicyDocumentsPage from './pages/policies/PolicyDocumentsPage.jsx'
import PolicyListPage from './pages/policies/PolicyListPage.jsx'
import SuspensionDetailPage from './pages/privacy/SuspensionDetailPage.jsx'
import SuspensionListPage from './pages/privacy/SuspensionListPage.jsx'
import MedianIncomePage from './pages/reference/MedianIncomePage.jsx'
import ReferenceDetailPage from './pages/reference/ReferenceDetailPage.jsx'
import ReferenceListPage from './pages/reference/ReferenceListPage.jsx'
import ReferenceNewPage from './pages/reference/ReferenceNewPage.jsx'

export const ROUTES = [
  { path: '/inquiries', Component: InquiryListPage },
  { path: '/inquiries/:inquiryId', Component: InquiryDetailPage },
  { path: '/privacy-requests', Component: SuspensionListPage },
  { path: '/privacy-requests/:requestId', Component: SuspensionDetailPage },
  { path: '/reference-values', Component: ReferenceListPage },
  { path: '/reference-values/new', Component: ReferenceNewPage },
  { path: '/reference-values/median-income', Component: MedianIncomePage },
  { path: '/reference-values/:referenceId', Component: ReferenceDetailPage },
  { path: '/legal-documents', Component: LegalListPage },
  { path: '/legal-documents/new', Component: LegalNewPage },
  { path: '/legal-documents/:type', Component: LegalDetailPage },
  { path: '/policies', Component: PolicyListPage },
  { path: '/policies/:policyId/documents', Component: PolicyDocumentsPage },
  { path: '/policies/:policyId/application-steps', Component: ApplicationStepsPage },
  { path: '/collection', Component: CollectionPage },
]
