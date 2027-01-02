import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Home from './pages/Home';
import Widgets from './pages/Widgets';
import Pricing from './pages/Pricing';
import Blog from './pages/Blog';
import BlogPost from './pages/BlogPost';
import Contact from './pages/Contact';
import ReferralLanding from './pages/ReferralLanding';
import PartnerSignup from './pages/PartnerSignup';
import PartnerDashboard from './pages/PartnerDashboard';
import ReferralAdmin from './pages/ReferralAdmin';
import NotFound from './pages/NotFound';

/** Reset scroll position on route change (but preserve in-page hash anchors). */
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/widgets" element={<Widgets />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:slug" element={<BlogPost />} />
        <Route path="/contact" element={<Contact />} />

        {/* Referral program. The landing page is where every partner link
            and QR code points, so its path stays short and shareable. */}
        <Route path="/r/:code" element={<ReferralLanding />} />
        <Route path="/partners" element={<PartnerSignup />} />
        <Route path="/partners/dashboard" element={<PartnerDashboard />} />
        <Route path="/referral-admin" element={<ReferralAdmin />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
