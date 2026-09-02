import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { LiveMonitorPage } from './pages/LiveMonitorPage';
// import { PlaceholderPage } from './pages/PlaceholderPage';
import { DashboardPage } from './pages/DashboardPage';
import { CourseManagementPage } from './pages/CourseManagementPage';
import { StudentManagementPage } from './pages/StudentManagementPage';
import { QuestionBankPage } from './pages/QuestionBankPage';
import { ExamFormPage } from './pages/ExamFormPage';
import { ExamSchedulePage } from './pages/ExamSchedulePage';
import { ViolationDetailPage } from './pages/ViolationDetailPage';
import { GradingPage } from './pages/GradingPage';
import { RecapPage } from './pages/RecapPage';
import { IntegrityReportPage } from './pages/IntegrityReportPage';
import { SettingsPage } from './pages/SettingsPage';
import { ProfilePage } from './pages/ProfilePage';
import { ImportDataPage } from './pages/ImportDataPage';
import { ApprovalPage } from './pages/ApprovalPage';
import { AbsensiPage } from './pages/AbsensiPage';
import { GuidePage } from './pages/GuidePage';
import { AboutTeamPage } from './pages/AboutTeamPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        
        {/* Public Route */}
        <Route path="/login" element={<LoginPage />} />
        
        {/* All Roles */}
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        } />

        <Route path="/profil" element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        } />

        {/* Live Monitoring (Super Admin, Dosen, Pengawas) */}
        <Route path="/live-monitoring" element={
          <ProtectedRoute allowedRoles={['super_admin', 'dosen']}>
            <LiveMonitorPage />
          </ProtectedRoute>
        } />
        
        <Route path="/detail-pelanggaran" element={
          <ProtectedRoute allowedRoles={['super_admin', 'admin_fakultas', 'dosen']}>
            <ViolationDetailPage />
          </ProtectedRoute>
        } />

        {/* Management (Super Admin, Dosen) */}
        <Route path="/manajemen-matkul" element={
          <ProtectedRoute allowedRoles={['super_admin', 'admin_fakultas', 'dosen']}>
            <CourseManagementPage />
          </ProtectedRoute>
        } />
        <Route path="/manajemen-mahasiswa" element={
          <ProtectedRoute allowedRoles={['super_admin', 'admin_fakultas']}>
            <StudentManagementPage />
          </ProtectedRoute>
        } />
        <Route path="/bank-soal" element={
          <ProtectedRoute allowedRoles={['super_admin', 'admin_fakultas', 'dosen']}>
            <QuestionBankPage />
          </ProtectedRoute>
        } />
        <Route path="/buat-ujian" element={
          <ProtectedRoute allowedRoles={['super_admin', 'admin_fakultas', 'dosen']}>
            <ExamFormPage />
          </ProtectedRoute>
        } />
        <Route path="/jadwal-ujian" element={
          <ProtectedRoute allowedRoles={['super_admin', 'admin_fakultas', 'dosen', 'staff_pelayanan']}>
            <ExamSchedulePage />
          </ProtectedRoute>
        } />
        <Route path="/penilaian" element={
          <ProtectedRoute allowedRoles={['super_admin', 'admin_fakultas', 'dosen']}>
            <GradingPage />
          </ProtectedRoute>
        } />
        <Route path="/rekapitulasi" element={
          <ProtectedRoute allowedRoles={['super_admin', 'admin_fakultas', 'dosen']}>
            <RecapPage />
          </ProtectedRoute>
        } />
        <Route path="/laporan-integritas" element={
          <ProtectedRoute allowedRoles={['super_admin', 'admin_fakultas', 'dosen']}>
            <IntegrityReportPage />
          </ProtectedRoute>
        } />

        {/* Settings (Super Admin Only) */}
        <Route path="/pengaturan" element={
          <ProtectedRoute allowedRoles={['super_admin']}>
            <SettingsPage />
          </ProtectedRoute>
        } />
        
        <Route path="/import-data" element={
          <ProtectedRoute allowedRoles={['super_admin']}>
            <ImportDataPage />
          </ProtectedRoute>
        } />
        
        <Route path="/approval-soal" element={
          <ProtectedRoute allowedRoles={['super_admin', 'admin_fakultas']}>
            <ApprovalPage />
          </ProtectedRoute>
        } />

        <Route path="/absensi" element={
          <ProtectedRoute allowedRoles={['super_admin', 'admin_fakultas', 'staff_pelayanan', 'dosen']}>
            <AbsensiPage />
          </ProtectedRoute>
        } />
        
        <Route path="/panduan" element={
          <ProtectedRoute>
            <GuidePage />
          </ProtectedRoute>
        } />
        
        <Route path="/tentang-tim" element={
          <ProtectedRoute>
            <AboutTeamPage />
          </ProtectedRoute>
        } />
        
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
