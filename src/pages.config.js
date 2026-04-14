import LaserDashboard       from './pages/LaserDashboard';
import LaserCustomers        from './pages/LaserCustomers';
import LaserCustomerDetail   from './pages/LaserCustomerDetail';
import LaserHealthForms      from './pages/LaserHealthForms';
import LaserHealthFormReview from './pages/LaserHealthFormReview';
import LaserHealthFormWizard from './pages/LaserHealthFormWizard';
import LaserDeals            from './pages/LaserDeals';
import LaserTreatments       from './pages/LaserTreatments';
import LaserClientPortal     from './pages/LaserClientPortal';
import LaserLanding          from './pages/LaserLanding';
import __Layout from './Layout.jsx';

export const PAGES = {
  "LaserDashboard":       LaserDashboard,
  "LaserCustomers":       LaserCustomers,
  "LaserCustomerDetail":  LaserCustomerDetail,
  "LaserHealthForms":     LaserHealthForms,
  "LaserHealthFormReview":LaserHealthFormReview,
  "LaserHealthFormWizard":LaserHealthFormWizard,
  "LaserDeals":           LaserDeals,
  "LaserTreatments":      LaserTreatments,
  "LaserClientPortal":    LaserClientPortal,
  "LaserLanding":         LaserLanding,
};

export const pagesConfig = {
  mainPage: "LaserDashboard",
  Pages: PAGES,
  Layout: __Layout,
};
