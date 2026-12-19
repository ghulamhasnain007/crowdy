import { Navigate, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import EmbedForm from "./pages/EmbedForm";
import FeatureDetail from "./pages/features/FeatureDetail";
import Activity from "./pages/admin/Activity";
import AdminLayout from "./pages/admin/AdminLayout";
import Campaigns from "./pages/admin/Campaigns";
import ContactDetail from "./pages/admin/ContactDetail";
import Contacts from "./pages/admin/Contacts";
import Dashboard from "./pages/admin/Dashboard";
import Deals from "./pages/admin/Deals";
import Inbox from "./pages/admin/Inbox";
import LeadDetailPage from "./pages/admin/LeadDetail";
import Leads from "./pages/admin/Leads";
import Login from "./pages/admin/Login";
import Settings from "./pages/admin/Settings";
import WebToLead from "./pages/admin/WebToLead";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/embed/forms/:slug" element={<EmbedForm />} />
      <Route path="/features/:slug" element={<FeatureDetail />} />
      <Route path="/admin/login" element={<Login initialTab="signin" />} />
      <Route path="/admin/signup" element={<Login initialTab="signup" />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="inbox" element={<Inbox />} />
        <Route path="leads" element={<Leads />} />
        <Route path="leads/:id" element={<LeadDetailPage />} />
        <Route path="campaigns" element={<Campaigns />} />
        <Route path="web-to-lead" element={<WebToLead />} />
        <Route path="contacts" element={<Contacts />} />
        <Route path="contacts/:id" element={<ContactDetail />} />
        <Route path="deals" element={<Deals />} />
        <Route path="activity" element={<Activity />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
