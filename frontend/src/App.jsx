 


import React, { useEffect, useState, Suspense } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import RequireUserAuth from "./components/RequireUserAuth.jsx";
import RequireAdminAuth from "./components/RequireAdminAuth.jsx";

// Public pages
import Home from "./pages/auth/Home.jsx";
import Login from "./pages/auth/Login.jsx";
import Register from "./pages/auth/Register.jsx";
import MaintenancePage from "./pages/error/MaintenancePage.jsx";
import ForgotPassword from "./pages/auth/ForgotPassword.jsx";
import ResetPassword from "./pages/auth/ResetPassword.jsx";

// User pages
import Dashboard from "./pages/user/Dashboard.jsx";
import UserProfile from "./pages/user/UserProfile.jsx";
import FAQPage from "./pages/user/FAQPage.jsx";
import UserWithdrawalHistory from "./pages/user/UserWithdrawalHistory.jsx";
import WalletHistory from "./pages/user/WalletHistory.jsx";
import AllTeamPage from "./pages/user/AllTeamPage.jsx";
import DirectTeamPage from "./pages/user/DirectTeamPage.jsx";
import DirectIncome from "./pages/user/DirectIncome.jsx";
import LevelIncome from "./pages/user/LevelIncome.jsx";
import DailyROIIncome from "./components/dashboard/DailyROI.jsx";
import MyTransfers from "./pages/user/MyTransfers.jsx";
import DepositHistory from "./pages/user/DepositHistory.jsx";
import TopupDetails from "./pages/user/TopupDetails.jsx";
import CommunityEarning from "./pages/user/CommunityEarning";
import Support from "./pages/user/Support.jsx";
import TransactionDetails from "./pages/user/TransactionDetails.jsx";
import DownlineBusiness from "./pages/user/DownlineBusiness.jsx";
import CreditToWallet from "./pages/user/CreditToWallet.jsx";
import Notifications from "./pages/user/Notifications.jsx";
import UserLayout from "./components/layout/UserLayout.jsx";
import TopUpModalWithInput from "./components/modals/TopUpModalWithInput.jsx";
import WithdrawalModal from "./components/modals/WithdrawalModal.jsx";
import CreditToWalletModal from "./components/modals/CreditToWalletModal.jsx";
import WalletTransferModal from "./components/modals/WalletTransferModal.jsx";
import RoiIncome from "./pages/user/RoiIncome";
import GlobalInvestment from "./pages/user/GlobalInvestment.jsx";
import GlobalTeam from "./pages/user/GlobalTeam";

// Lazy user pages
const UserPackages = React.lazy(() => import("./pages/user/UserPackages.jsx"));
const UserCompoundPackages = React.lazy(() =>
  import("./pages/user/UserCompoundPackages.jsx")
);

// Admin pages
import AdminLogin from "./pages/admin/AdminLogin.jsx";
import AdminLayout from "./pages/admin/AdminLayout.jsx";
import AdminDashboard from "./pages/admin/Admin.jsx";
import UserListTable from "./pages/admin/UserListTable.jsx";
import DepositTable from "./pages/admin/DepositTable.jsx";
import AdminTransactions from "./pages/admin/AdminTransactions.jsx";
import TotalTopUpPage from "./pages/admin/TotalTopUpPage.jsx";
import HighestActivePackagesPage from "./pages/admin/HighestActivePackagesPage.jsx";
import SystemIncomeReport from "./pages/admin/SystemIncomeReport";
import TotalAutoCompoundPage from "./pages/admin/TotalAutoCompoundPage";
import AdminSettingsPage from "./pages/admin/AdminSettingsPage.jsx";
import RequestWithdrawalPage from "./pages/admin/RequestWithdrawalPage.jsx";
import AllWithdrawalsPage from "./pages/admin/AllWithdrawalsPage.jsx";
import DirectIncomePage from "./pages/admin/DirectIncomePage.jsx";
import LevelIncomePage from "./pages/admin/LevelIncomePage.jsx";
import WalletSummaryPage from "./pages/admin/WalletSummaryPage.jsx";
import UserFundOverview from "./pages/admin/UserFundOverview.jsx";
import CreditToWalletPage from "./pages/admin/CreditToWallet.jsx";
import BlockedUsers from "./pages/admin/BlockedUsers.jsx";
import ReverseTransaction from "./pages/admin/ReverseTransaction.jsx";
import AddUser from "./pages/admin/AddUser.jsx";
import AdminNotifications from "./pages/admin/AdminCreateNotification.jsx";
import AdminSupport from "./pages/admin/AdminSupport.jsx";
import ManualDeposit from "./pages/admin/ManualDeposit.jsx";
import AdminLoginStats from "./pages/admin/AdminLoginStats.jsx";
import AdminSecurity from "./pages/admin/AdminSecurity.jsx";
import DeviceManager from "./pages/admin/DeviceManager.jsx";
import AdminManageUsers from "./pages/admin/AdminManageUsers.jsx";
import MonthlyRewardReport from "./pages/admin/MonthlyRewardReport.jsx";
import MonthlySalaryClaims from "./pages/admin/MonthlySalaryClaims.jsx";
import SalaryCronPredictor from "./pages/admin/SalaryCronPredictor.jsx";
import WalletDirectStats from "./pages/admin/WalletDirectStats";
import UserDirectsReport from "./pages/admin/UserDirectsReport";
import UserLifetimeTxReport from "./pages/admin/UserLifetimeTxReport";
import LeaderAutoWithdraw from "./pages/admin/LeaderAutoWithdraw";
import DepositAddressMonitor from "./pages/admin/DepositAddressMonitor";
import IndiaBoostControl from "./pages/admin/IndiaBoostControl";
import UserLevelReport from "./pages/admin/UserLevelReport";
import ChangeSponsor from "./pages/admin/ChangeSponsor";
import WalletUpdateHistory from "./pages/admin/WalletUpdateHistory";

// NOTE: The source provided references BoosterOfferPage, AdminLuckyWinner and
// AdminPromoVideo but does not include their imports. Add the correct project
// imports for these three components before using their routes.

const WealthBackdrop = () => (
  <>
    <div className="gw-ambient-grid" />
    <div className="gw-ambient-glow gw-ambient-glow-violet" />
    <div className="gw-ambient-glow gw-ambient-glow-cyan" />
    <div className="gw-ambient-grain" />
    <div className="gw-ambient-vignette" />
  </>
);

const WealthLoader = ({ label = "Loading your workspace", fullScreen = true }) => (
  <div
    className={`gw-loader ${fullScreen ? "gw-loader-screen" : "gw-loader-inline"}`}
    role="status"
    aria-live="polite"
    aria-busy="true"
    aria-label={label}
  >
    {fullScreen && <WealthBackdrop />}

    <div className="gw-loader-card">
      <div className="gw-loader-visual" aria-hidden="true">
        <div className="gw-loader-orbit gw-loader-orbit-outer" />
        <div className="gw-loader-orbit gw-loader-orbit-inner" />
        <div className="gw-loader-core">
          <span className="gw-loader-monogram">N</span>
          <span className="gw-loader-core-spark">✦</span>
        </div>
        <span className="gw-loader-orbit-node gw-loader-orbit-node-one" />
        <span className="gw-loader-orbit-node gw-loader-orbit-node-two" />
      </div>

      <div className="gw-loader-brand" aria-label="Nexa Global">
        <span className="gw-loader-brand-main">NEXA</span>
        <span className="gw-loader-brand-accent">GLOBAL</span>
      </div>

      <p className="gw-loader-caption">
        {label}
        <span className="gw-loader-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </p>

      <div className="gw-loader-progress" aria-hidden="true">
        <span />
      </div>

      <div className="gw-loader-status">
        <span className="gw-loader-status-light" />
        <span>SECURE MEMBER EXPERIENCE</span>
        <span className="gw-loader-status-divider" />
        <span className="gw-loader-status-wait">PLEASE WAIT</span>
      </div>

      <div className="gw-loader-decoration" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
    </div>
  </div>
);

const PageLoader = () => (
  <div className="gw-page-loading" role="presentation">
    <WealthBackdrop />
    <WealthLoader label="Preparing your page" fullScreen={false} />
  </div>
);

const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
};

const readStoredUserId = () => {
  try {
    return JSON.parse(localStorage.getItem("user") || "null")?.userId || null;
  } catch {
    return null;
  }
};

function WithdrawalCenterPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const returnTo =
    typeof location.state?.from === "string" && location.state.from
      ? location.state.from
      : "/dashboard";

  return (
    <RequireUserAuth>
      <UserLayout>
        <WithdrawalModal
          mode="page"
          onClose={() => navigate(returnTo, { replace: true })}
        />
      </UserLayout>
    </RequireUserAuth>
  );
}

function CreditCenterPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const returnTo =
    typeof location.state?.from === "string" && location.state.from
      ? location.state.from
      : "/dashboard";

  return (
    <RequireUserAuth>
      <UserLayout>
        <CreditToWalletModal
          mode="page"
          onClose={() => navigate(returnTo, { replace: true })}
        />
      </UserLayout>
    </RequireUserAuth>
  );
}

function TransferCenterPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const returnTo =
    typeof location.state?.from === "string" && location.state.from
      ? location.state.from
      : "/dashboard";

  return (
    <RequireUserAuth>
      <UserLayout>
        <WalletTransferModal
          mode="page"
          onClose={() => navigate(returnTo, { replace: true })}
        />
      </UserLayout>
    </RequireUserAuth>
  );
}

function AppContent() {
  const location = useLocation();
  const [maintenance, setMaintenance] = useState(false);
  const [checked, setChecked] = useState(false);
  const [whitelist, setWhitelist] = useState([]);

  const isAdmin = Boolean(localStorage.getItem("adminToken"));
  const hostname = window.location.hostname;
  const isGoodSubdomain = hostname.startsWith("pure.");

  useEffect(() => {
    setMaintenance(false);
    setWhitelist([]);
    setChecked(true);
  }, []);

  const currentUserId = readStoredUserId();
  const isAllowed = !maintenance || whitelist.includes(currentUserId) || isAdmin;

  if (!checked) {
    return (
      <div className="gw-initial-loading">
        <WealthBackdrop />
        <WealthLoader label="Starting Nexa Global" fullScreen={false} />
      </div>
    );
  }

  if (!isAllowed) return <MaintenancePage />;

  return (
    <div className="gw-app-shell">
      <WealthBackdrop />
      <div className="gw-app-content">
        <ScrollToTop />
        <Suspense fallback={<PageLoader />}>
          {isGoodSubdomain ? (
            <Routes>
              <Route path="/" element={<Navigate to="/community-access" replace />} />
              <Route path="/community-access" element={<AdminLogin />} />
              <Route
                path="/super-panal"
                element={
                  <RequireAdminAuth>
                    <AdminLayout />
                  </RequireAdminAuth>
                }
              >
                <Route index element={<AdminDashboard />} />
                <Route path="users" element={<UserListTable />} />
                <Route path="topups" element={<TotalTopUpPage />} />
                <Route path="highest-active-packages" element={<HighestActivePackagesPage />} />
                <Route path="auto-compound" element={<TotalAutoCompoundPage />} />
                <Route path="income-reports" element={<SystemIncomeReport />} />
                <Route path="deposits" element={<DepositTable />} />
                <Route path="address-monitor" element={<DepositAddressMonitor />} />
                <Route path="india-boost" element={<IndiaBoostControl />} />
                {/* Add the correct import for BoosterOfferPage in this file. */}
                <Route path="booster-offer" element={<div className="p-6 text-slate-300">Booster offer page import is required.</div>} />
                <Route path="change-sponsor" element={<ChangeSponsor />} />
                <Route path="wallet-history" element={<WalletUpdateHistory />} />
                <Route path="security" element={<AdminSecurity />} />
                <Route path="withdrawals/request" element={<RequestWithdrawalPage />} />
                <Route path="withdrawals/all" element={<AllWithdrawalsPage />} />
                <Route path="direct-income" element={<DirectIncomePage />} />
                <Route path="notifications" element={<AdminNotifications />} />
                <Route path="level-income" element={<LevelIncomePage />} />
                <Route path="wallet-summary" element={<WalletSummaryPage />} />
                <Route path="user-fund-overview" element={<UserFundOverview />} />
                {/* <Route path="credit-to-wallet" element={<CreditToWalletPage />} /> */}
                <Route path="blocked-users" element={<BlockedUsers />} />
                <Route path="transactions" element={<AdminTransactions />} />
                <Route path="user-level-report" element={<UserLevelReport />} />
                <Route path="wallet-direct-stats" element={<WalletDirectStats />} />
                <Route path="user-directs" element={<UserDirectsReport />} />
                <Route path="user-lifetime-tx" element={<UserLifetimeTxReport />} />
                <Route path="leader-auto-withdraw" element={<LeaderAutoWithdraw />} />
                <Route path="reward-progress" element={<MonthlyRewardReport />} />
                <Route path="salary-claims" element={<MonthlySalaryClaims />} />
                <Route path="salary-cron-predictor" element={<SalaryCronPredictor />} />
                {/* Add the correct import for AdminLuckyWinner in this file. */}
                <Route path="lucky-winners" element={<div className="p-6 text-slate-300">Lucky winners page import is required.</div>} />
                <Route path="settings" element={<AdminSettingsPage />} />
                <Route path="transactions/reverse" element={<ReverseTransaction />} />
                <Route path="login-stats" element={<AdminLoginStats />} />
                <Route path="add-user" element={<AddUser />} />
                <Route path="manual-deposit" element={<ManualDeposit />} />
                {/* Add the correct import for AdminPromoVideo in this file. */}
                <Route path="promo-video" element={<div className="p-6 text-slate-300">Promo video page import is required.</div>} />
                <Route path="device-manager" element={<DeviceManager />} />
                <Route path="manage-users" element={<AdminManageUsers />} />
                <Route path="support" element={<AdminSupport />} />
              </Route>
              <Route path="*" element={<Navigate to="/community-access" replace />} />
            </Routes>
          ) : (
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/maintenance" element={<MaintenancePage />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password/:token" element={<ResetPassword />} />

              <Route path="/dashboard" element={<RequireUserAuth><UserLayout><Dashboard /></UserLayout></RequireUserAuth>} />
              <Route path="/dashboard/:userId" element={<RequireUserAuth><UserLayout><Dashboard /></UserLayout></RequireUserAuth>} />
              <Route path="/activate-package" element={<RequireUserAuth><UserLayout><TopUpModalWithInput mode="page" /></UserLayout></RequireUserAuth>} />
              <Route
                path="/withdrawal-center"
                element={<WithdrawalCenterPage />}
              />
              <Route
                path="/transfer-center"
                element={<TransferCenterPage />}
              />
              <Route
                path="/credit-center"
                element={<CreditCenterPage />}
              />
              {/* Alias used by the dashboard Credit to Wallet quick action. */}
              <Route
                path="/credit-to-wallet"
                element={<CreditCenterPage />}
              />
              <Route
                path="/global-investment"
                element={
                  <RequireUserAuth>
                    <UserLayout>
                      <GlobalInvestment />
                    </UserLayout>
                  </RequireUserAuth>
                }
              />
              <Route path="/profile" element={<RequireUserAuth><UserLayout><UserProfile /></UserLayout></RequireUserAuth>} />
              <Route path="/faq" element={<RequireUserAuth><UserLayout><FAQPage /></UserLayout></RequireUserAuth>} />
              <Route path="/withdrawals" element={<RequireUserAuth><UserLayout><UserWithdrawalHistory /></UserLayout></RequireUserAuth>} />
              <Route path="/notifications" element={<RequireUserAuth><UserLayout><Notifications /></UserLayout></RequireUserAuth>} />
              <Route path="/wallet-history" element={<RequireUserAuth><UserLayout><WalletHistory /></UserLayout></RequireUserAuth>} />
              <Route path="/direct-team" element={<RequireUserAuth><UserLayout><DirectTeamPage /></UserLayout></RequireUserAuth>} />
              <Route path="/all-team" element={<RequireUserAuth><UserLayout><AllTeamPage /></UserLayout></RequireUserAuth>} />
              <Route path="/my-packages" element={<RequireUserAuth><UserLayout><UserPackages /></UserLayout></RequireUserAuth>} />
              <Route path="/my-compound-packages" element={<RequireUserAuth><UserLayout><UserCompoundPackages /></UserLayout></RequireUserAuth>} />
              <Route path="/global-team" element={<RequireUserAuth><UserLayout><GlobalTeam /></UserLayout></RequireUserAuth>} />
              <Route path="/global-community" element={<Navigate to="/global-team" replace />} />
              <Route path="/roi-income" element={<RequireUserAuth><UserLayout><RoiIncome /></UserLayout></RequireUserAuth>} />
              <Route path="/community-income" element={<RequireUserAuth><UserLayout><CommunityEarning /></UserLayout></RequireUserAuth>} />
              <Route path="/level-income" element={<RequireUserAuth><UserLayout><LevelIncome /></UserLayout></RequireUserAuth>} />
              <Route path="/direct-income" element={<RequireUserAuth><UserLayout><DirectIncome /></UserLayout></RequireUserAuth>} />
              <Route path="/daily-roi" element={<RequireUserAuth><UserLayout><DailyROIIncome /></UserLayout></RequireUserAuth>} />
              <Route path="/my-transfers" element={<RequireUserAuth><UserLayout><MyTransfers /></UserLayout></RequireUserAuth>} />
              <Route path="/deposit-history" element={<RequireUserAuth><UserLayout><DepositHistory /></UserLayout></RequireUserAuth>} />
              <Route path="/topup-details" element={<RequireUserAuth><UserLayout><TopupDetails /></UserLayout></RequireUserAuth>} />
              <Route path="/support" element={<RequireUserAuth><UserLayout><Support /></UserLayout></RequireUserAuth>} />
              <Route path="/transaction-details" element={<RequireUserAuth><UserLayout><TransactionDetails /></UserLayout></RequireUserAuth>} />
              <Route path="/downline-business" element={<RequireUserAuth><UserLayout><DownlineBusiness /></UserLayout></RequireUserAuth>} />
              {/* <Route path="/credit-to-wallet" element={<RequireUserAuth><UserLayout><CreditToWallet /></UserLayout></RequireUserAuth>} /> */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          )}
        </Suspense>
      </div>
    </div>
  );
}

function AppWithAuthReady() {
  const { ready } = useAuth();

  if (!ready) {
    return (
      <div className="gw-initial-loading">
        <WealthBackdrop />
        <WealthLoader label="Securing your session" fullScreen={false} />
      </div>
    );
  }

  return <AppContent />;
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <style>{`
          :root {
            color-scheme: dark;
            --gw-violet: #9270ff;
            --gw-violet-bright: #c4b5fd;
            --gw-cyan: #42d8e8;
            --gw-bg: #070812;
          }

          * { box-sizing: border-box; }
          html { background: var(--gw-bg); }
          body {
            margin: 0;
            min-width: 320px;
            background: var(--gw-bg);
            color: #f4f2ff;
            -webkit-font-smoothing: antialiased;
          }

          .gw-app-shell,
          .gw-initial-loading,
          .gw-page-loading {
            position: relative;
            isolation: isolate;
            min-height: 100vh;
            min-height: 100svh;
            overflow: hidden;
            background:
              radial-gradient(ellipse at 82% -12%, rgba(111, 75, 220, .19), transparent 44%),
              radial-gradient(ellipse at 4% 100%, rgba(30, 183, 207, .08), transparent 40%),
              #070812;
          }

          .gw-app-content {
            position: relative;
            z-index: 2;
            min-height: 100vh;
          }

          .gw-ambient-grid {
            position: fixed;
            inset: 0;
            z-index: 0;
            pointer-events: none;
            opacity: .18;
            background-image:
              linear-gradient(rgba(164, 143, 255, .075) 1px, transparent 1px),
              linear-gradient(90deg, rgba(164, 143, 255, .075) 1px, transparent 1px);
            background-size: 58px 58px;
            mask-image: radial-gradient(ellipse at center, black 12%, transparent 78%);
          }

          .gw-ambient-glow {
            position: fixed;
            z-index: 0;
            pointer-events: none;
            border-radius: 50%;
            filter: blur(110px);
            animation: gw-glow-drift 18s ease-in-out infinite alternate;
          }

          .gw-ambient-glow-violet {
            width: 470px;
            height: 470px;
            top: -285px;
            right: -125px;
            background: rgba(112, 75, 230, .42);
          }

          .gw-ambient-glow-cyan {
            width: 390px;
            height: 390px;
            bottom: -255px;
            left: -155px;
            background: rgba(23, 183, 207, .20);
            animation-delay: -8s;
          }

          .gw-ambient-grain {
            position: fixed;
            inset: 0;
            z-index: 0;
            pointer-events: none;
            opacity: .022;
            background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.55'/%3E%3C/svg%3E");
          }

          .gw-ambient-vignette {
            position: fixed;
            inset: 0;
            z-index: 0;
            pointer-events: none;
            background: radial-gradient(ellipse at center, transparent 35%, rgba(2, 3, 10, .58) 100%);
          }

          .gw-initial-loading,
          .gw-page-loading {
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 22px;
          }

          .gw-loader {
            position: relative;
            isolation: isolate;
            display: flex;
            width: 100%;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            z-index: 1;
            color: #f5f3ff;
            background: transparent;
          }

          .gw-loader-screen,
          .gw-loader-inline {
            min-height: 100vh;
            min-height: 100svh;
          }

          .gw-loader-card {
            position: relative;
            display: flex;
            width: min(100%, 440px);
            flex-direction: column;
            align-items: center;
            overflow: hidden;
            padding: 42px 34px 28px;
            border: 1px solid rgba(180, 160, 255, .17);
            border-radius: 30px;
            background:
              radial-gradient(circle at 50% 0%, rgba(126, 93, 244, .17), transparent 48%),
              linear-gradient(155deg, rgba(24, 25, 48, .96), rgba(9, 11, 24, .97) 72%);
            box-shadow:
              0 34px 100px rgba(0, 0, 0, .48),
              inset 0 1px 0 rgba(255, 255, 255, .055),
              0 0 70px rgba(115, 82, 230, .08);
            text-align: center;
            animation: gw-card-arrive .65s cubic-bezier(.2, .75, .25, 1) both;
          }

          .gw-loader-card::before,
          .gw-loader-card::after {
            position: absolute;
            right: 18px;
            left: 18px;
            height: 1px;
            content: "";
            pointer-events: none;
          }

          .gw-loader-card::before {
            top: 0;
            background: linear-gradient(90deg, transparent, rgba(173, 151, 255, .55), transparent);
          }

          .gw-loader-card::after {
            bottom: 0;
            background: linear-gradient(90deg, transparent, rgba(65, 216, 232, .24), transparent);
          }

          .gw-loader-visual {
            position: relative;
            display: grid;
            width: 132px;
            height: 132px;
            margin-bottom: 25px;
            place-items: center;
          }

          .gw-loader-orbit {
            position: absolute;
            border-radius: 50%;
            pointer-events: none;
          }

          .gw-loader-orbit-outer {
            inset: 2px;
            border: 1px solid rgba(168, 146, 255, .20);
            border-top-color: rgba(190, 174, 255, .95);
            border-right-color: rgba(66, 216, 232, .58);
            box-shadow: 0 0 24px rgba(139, 111, 255, .12);
            animation: gw-orbit-spin 5.5s linear infinite;
          }

          .gw-loader-orbit-inner {
            inset: 13px;
            border: 1px dashed rgba(124, 215, 232, .31);
            border-bottom-color: rgba(124, 215, 232, .9);
            animation: gw-orbit-spin-reverse 8s linear infinite;
          }

          .gw-loader-core {
            position: relative;
            display: grid;
            width: 82px;
            height: 82px;
            place-items: center;
            border: 1px solid rgba(198, 184, 255, .44);
            border-radius: 25px;
            background: linear-gradient(145deg, rgba(125, 94, 247, .32), rgba(10, 14, 31, .98) 72%);
            box-shadow:
              0 12px 36px rgba(0, 0, 0, .42),
              inset 0 0 25px rgba(149, 124, 255, .18),
              0 0 34px rgba(119, 91, 238, .20);
            animation: gw-core-pulse 2.8s ease-in-out infinite;
          }

          .gw-loader-core::before {
            position: absolute;
            inset: 6px;
            border: 1px solid rgba(218, 211, 255, .12);
            border-radius: 19px;
            content: "";
          }

          .gw-loader-monogram {
            position: relative;
            z-index: 1;
            color: #f2edff;
            font: 800 37px/1 Georgia, "Times New Roman", serif;
            letter-spacing: -.1em;
            text-shadow: 0 0 24px rgba(192, 177, 255, .60);
            transform: translateX(-2px);
          }

          .gw-loader-core-spark {
            position: absolute;
            top: 10px;
            right: 11px;
            color: #68e6ef;
            font-size: 11px;
            text-shadow: 0 0 12px rgba(66, 216, 232, .9);
          }

          .gw-loader-orbit-node {
            position: absolute;
            z-index: 2;
            width: 7px;
            height: 7px;
            border: 1px solid rgba(232, 249, 255, .7);
            border-radius: 50%;
            background: #8a7bff;
            box-shadow: 0 0 13px 3px rgba(137, 119, 255, .55);
          }

          .gw-loader-orbit-node-one {
            top: 15px;
            right: 19px;
          }

          .gw-loader-orbit-node-two {
            bottom: 18px;
            left: 17px;
            width: 5px;
            height: 5px;
            background: #51dce9;
            box-shadow: 0 0 12px 3px rgba(81, 220, 233, .5);
          }

          .gw-loader-brand {
            display: flex;
            align-items: baseline;
            justify-content: center;
            gap: 9px;
            letter-spacing: .20em;
            line-height: 1;
          }

          .gw-loader-brand-main {
            color: #f5f2ff;
            font: 800 27px/1 Georgia, "Times New Roman", serif;
            text-shadow: 0 2px 22px rgba(186, 169, 255, .15);
          }

          .gw-loader-brand-accent {
            color: #a998ff;
            font: 700 12px/1 Arial, sans-serif;
            letter-spacing: .26em;
          }

          .gw-loader-caption {
            display: flex;
            min-height: 17px;
            align-items: center;
            justify-content: center;
            gap: 5px;
            margin: 15px 0 22px;
            color: #aaa9c4;
            font-size: 10px;
            font-weight: 700;
            letter-spacing: .17em;
            text-transform: uppercase;
          }

          .gw-loader-dots {
            display: inline-flex;
            gap: 3px;
            align-items: center;
          }

          .gw-loader-dots i {
            width: 3px;
            height: 3px;
            border-radius: 50%;
            background: #82e8ef;
            opacity: .25;
            animation: gw-dot-pulse 1.15s ease-in-out infinite;
          }

          .gw-loader-dots i:nth-child(2) { animation-delay: .16s; }
          .gw-loader-dots i:nth-child(3) { animation-delay: .32s; }

          .gw-loader-progress {
            position: relative;
            width: min(100%, 248px);
            height: 4px;
            overflow: hidden;
            border: 1px solid rgba(176, 159, 255, .11);
            border-radius: 20px;
            background: rgba(255, 255, 255, .055);
          }

          .gw-loader-progress span {
            position: absolute;
            top: 0;
            bottom: 0;
            left: -38%;
            width: 38%;
            border-radius: inherit;
            background: linear-gradient(90deg, transparent, #a995ff 38%, #63e2ed 78%, transparent);
            box-shadow: 0 0 15px rgba(126, 174, 255, .72);
            animation: gw-progress-sweep 1.65s cubic-bezier(.55, .05, .35, .95) infinite;
          }

          .gw-loader-status {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            margin-top: 17px;
            color: rgba(185, 184, 214, .65);
            font-size: 7px;
            font-weight: 800;
            letter-spacing: .15em;
          }

          .gw-loader-status-light {
            width: 5px;
            height: 5px;
            border-radius: 50%;
            background: #57dfc0;
            box-shadow: 0 0 10px rgba(87, 223, 192, .75);
            animation: gw-status-blink 1.8s ease-in-out infinite;
          }

          .gw-loader-status-divider {
            width: 1px;
            height: 9px;
            background: rgba(190, 181, 235, .20);
          }

          .gw-loader-status-wait { color: rgba(147, 140, 192, .62); }

          .gw-loader-decoration {
            display: flex;
            gap: 5px;
            align-items: center;
            margin-top: 25px;
            opacity: .5;
          }

          .gw-loader-decoration span {
            width: 3px;
            height: 3px;
            border-radius: 50%;
            background: #8e7bff;
          }

          .gw-loader-decoration span:nth-child(2),
          .gw-loader-decoration span:nth-child(4) {
            width: 18px;
            height: 1px;
            border-radius: 2px;
            background: linear-gradient(90deg, transparent, #6cdded, transparent);
          }

          @keyframes gw-card-arrive {
            from { opacity: 0; transform: translateY(12px) scale(.985); }
            to { opacity: 1; transform: translateY(0) scale(1); }
          }

          @keyframes gw-orbit-spin { to { transform: rotate(360deg); } }
          @keyframes gw-orbit-spin-reverse { to { transform: rotate(-360deg); } }
          @keyframes gw-core-pulse {
            0%, 100% { transform: scale(1); box-shadow: 0 12px 36px rgba(0,0,0,.42), inset 0 0 25px rgba(149,124,255,.18), 0 0 34px rgba(119,91,238,.20); }
            50% { transform: scale(1.045); box-shadow: 0 12px 36px rgba(0,0,0,.42), inset 0 0 29px rgba(149,124,255,.25), 0 0 48px rgba(119,91,238,.31); }
          }
          @keyframes gw-progress-sweep { 0% { left: -38%; } 100% { left: 105%; } }
          @keyframes gw-dot-pulse { 0%, 80%, 100% { opacity: .25; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-2px); } }
          @keyframes gw-status-blink { 0%, 100% { opacity: .55; } 50% { opacity: 1; } }
          @keyframes gw-glow-drift { from { transform: translate3d(0,0,0) scale(.96); } to { transform: translate3d(-24px,26px,0) scale(1.06); } }

          @media (max-width: 480px) {
            .gw-initial-loading,
            .gw-page-loading { padding: 14px; }
            .gw-loader-card { width: min(100%, 390px); padding: 34px 20px 24px; border-radius: 25px; }
            .gw-loader-visual { width: 116px; height: 116px; margin-bottom: 21px; }
            .gw-loader-core { width: 74px; height: 74px; border-radius: 22px; }
            .gw-loader-monogram { font-size: 33px; }
            .gw-loader-brand-main { font-size: 24px; }
            .gw-loader-brand-accent { font-size: 10px; }
            .gw-loader-caption { font-size: 9px; letter-spacing: .12em; }
            .gw-loader-status { gap: 6px; font-size: 6px; letter-spacing: .11em; }
          }

          @media (prefers-reduced-motion: reduce) {
            *, *::before, *::after {
              scroll-behavior: auto !important;
              animation-duration: .01ms !important;
              animation-iteration-count: 1 !important;
              transition-duration: .01ms !important;
            }
          }

          .Toastify__toast {
            border: 1px solid rgba(157, 135, 255, .22) !important;
            border-radius: 13px !important;
            background: #11121f !important;
            color: #f4f2ff !important;
            box-shadow: 0 18px 55px rgba(0, 0, 0, .4) !important;
          }

          .Toastify__progress-bar { background: var(--gw-violet) !important; }
          .Toastify__close-button { color: #c7bfff !important; }
        `}</style>
        <AppWithAuthReady />
        <ToastContainer theme="dark" position="top-right" autoClose={3000} />
      </Router>
    </AuthProvider>
  );
}
