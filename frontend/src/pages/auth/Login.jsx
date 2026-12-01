import React, { useEffect, useMemo, useRef, useState } from "react";
import api from "../../api/axios";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import {
  ArrowRight, ArrowUpRight, ChevronDown, Eye, EyeOff, Fingerprint,
  KeyRound, LoaderCircle, LockKeyhole, ShieldCheck, Sparkles,
  UserRound, X, AlertCircle, Crown, Globe2
} from "lucide-react";

const UserLogin = () => {
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [savedUsers, setSavedUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const userFieldRef = useRef(null);

  // Keep the existing admin-to-member auto-login handoff.
  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const urlToken = queryParams.get("token");
    const urlUser = queryParams.get("user");
    if (!urlToken || !urlUser) return;

    try {
      const userData = JSON.parse(decodeURIComponent(urlUser));
      localStorage.setItem("token", urlToken);
      localStorage.setItem("user", JSON.stringify(userData));
      login(userData, urlToken);
      window.history.replaceState({}, document.title, "/login");
      window.location.replace("/dashboard");
    } catch {
      setError("This sign-in link is invalid or has expired. Please sign in again.");
    }
  }, [location.search, login]);

  // Remember account IDs only; never store passwords in local storage.
  useEffect(() => {
    try {
      const users = JSON.parse(localStorage.getItem("savedUsers") || "[]");
      const safeUsers = Array.isArray(users)
        ? users.filter((item) => item && typeof item.id === "string")
            .map((item) => ({ id: item.id })).slice(0, 5)
        : [];
      localStorage.setItem("savedUsers", JSON.stringify(safeUsers));
      setSavedUsers(safeUsers);
    } catch {
      setSavedUsers([]);
    }
  }, []);

  useEffect(() => {
    if (!userId.trim()) setFilteredUsers(savedUsers);
    else {
      const search = userId.toLowerCase();
      setFilteredUsers(savedUsers.filter((item) => item.id.toLowerCase().includes(search)));
    }
  }, [userId, savedUsers]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (userFieldRef.current && !userFieldRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleUserSelect = (id) => {
    const selected = savedUsers.find((item) => item.id === id);
    if (!selected) return;
    setUserId(selected.id);
    setPassword("");
    setDropdownOpen(false);
    setError("");
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);

    try {
      const fingerprintAgent = await FingerprintJS.load();
      const fingerprint = await fingerprintAgent.get();

      const response = await api.post("/auth/login", {
        userId: userId.trim().toUpperCase(),
        password,
        deviceId: fingerprint.visitorId,
      });

      const { token, user } = response.data;
      login(user, token);

      if (rememberMe) {
        const normalizedId = userId.trim().toUpperCase();
        const updatedUsers = [
          { id: normalizedId },
          ...savedUsers.filter((item) => item.id.toUpperCase() !== normalizedId),
        ].slice(0, 5);
        localStorage.setItem("savedUsers", JSON.stringify(updatedUsers));
        setSavedUsers(updatedUsers);
      }

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "We couldn't sign you in. Check your details and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const hasSavedMatches = useMemo(
    () => dropdownOpen && filteredUsers.length > 0,
    [dropdownOpen, filteredUsers]
  );

  return (
    <div className="gw-access">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@400;500;600;700&display=swap');
        .gw-access{
          --gold:#d9ad48;--gold2:#f8e7ae;--gold3:#9b6c22;--ink:#050604;
          min-height:100vh;position:relative;isolation:isolate;overflow:hidden;
          display:grid;grid-template-columns:minmax(0,1.08fr) minmax(420px,.92fr);
          background:#050604;color:#f7f0df;font-family:'DM Sans',sans-serif;
        }
        .gw-access *{box-sizing:border-box}
        .gw-access a{text-decoration:none}
        .gw-access:before{content:"";position:absolute;z-index:-1;inset:0;pointer-events:none;
          background:radial-gradient(ellipse at 12% 8%,rgba(213,165,62,.12),transparent 35%),
          radial-gradient(ellipse at 92% 95%,rgba(213,165,62,.1),transparent 35%)}
        .gw-access-art{min-height:100vh;position:relative;display:flex;flex-direction:column;
          justify-content:space-between;padding:38px clamp(26px,5vw,78px);overflow:hidden;
          border-right:1px solid rgba(220,180,86,.18);
          background:linear-gradient(145deg,rgba(18,17,11,.97),rgba(5,6,4,.98) 65%)}
        .gw-access-art:before{content:"";position:absolute;width:min(780px,90vw);aspect-ratio:1;
          left:50%;top:51%;transform:translate(-50%,-50%);border-radius:50%;
          border:1px solid rgba(225,185,89,.15);
          box-shadow:0 0 0 34px rgba(225,185,89,.025),0 0 0 85px rgba(225,185,89,.018),0 0 0 145px rgba(225,185,89,.012)}
        .gw-access-art:after{content:"";position:absolute;inset:0;pointer-events:none;opacity:.12;
          background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);
          background-size:58px 58px;mask-image:linear-gradient(to bottom,black,transparent 88%)}
        .gw-access-brand{position:relative;z-index:2;width:min(290px,62vw);display:block;padding:11px 14px;
          background:#000;border:1px solid rgba(224,184,83,.24)}
        .gw-access-brand img{display:block;width:100%;height:auto;object-fit:contain}
        .gw-access-showcase{position:relative;z-index:2;max-width:650px;margin:55px auto;text-align:center}
        .gw-access-mark{width:clamp(145px,18vw,220px);aspect-ratio:1;margin:0 auto 38px;display:grid;place-items:center;
          position:relative;border-radius:50%;border:1px solid rgba(240,207,126,.55);
          background:radial-gradient(circle at 42% 32%,#302510,#11110c 64%,#080805);
          box-shadow:0 0 85px rgba(215,169,67,.16),inset 0 0 55px rgba(215,169,67,.14)}
        .gw-access-mark:before,.gw-access-mark:after{content:"";position:absolute;inset:-13px;border:1px solid rgba(225,185,89,.28);border-radius:50%}
        .gw-access-mark:after{inset:-30px;border-style:dashed;opacity:.6}
        .gw-access-mark svg{color:var(--gold2);filter:drop-shadow(0 0 15px rgba(245,211,132,.4))}

        .nexa-login-planet-wrap{isolation:isolate}
        .nexa-login-planet{
          position:relative;z-index:2;width:76%;aspect-ratio:1;border-radius:50%;
          background:
            repeating-linear-gradient(168deg,transparent 0 14px,rgba(242,126,210,.32) 17px 22px,transparent 26px 38px),
            radial-gradient(circle at 28% 22%,#c8b8ff 0%,#8b6cf0 32%,#5432a8 68%,#17103c 100%);
          box-shadow:inset -25px -22px 38px rgba(4,2,20,.65),0 0 55px rgba(128,90,255,.38);
        }
        .nexa-login-orbit{
          position:absolute;z-index:3;width:145%;height:52%;border:8px solid rgba(67,220,239,.25);
          border-left-color:rgba(67,220,239,.68);border-bottom-color:rgba(157,115,255,.7);
          border-radius:50%;transform:rotate(23deg);box-shadow:0 0 24px rgba(65,211,234,.24);
        }
        .gw-access-overline{display:flex;align-items:center;justify-content:center;gap:12px;color:var(--gold);font-size:9px;font-weight:800;letter-spacing:.27em}
        .gw-access-overline:before,.gw-access-overline:after{content:"";width:28px;height:1px;background:var(--gold3)}
        .gw-access-showcase h1{margin:19px 0 15px;font:700 clamp(38px,5vw,68px)/.98 'Space Grotesk';letter-spacing:-.075em}
        .gw-access-gold{background:linear-gradient(105deg,#fff0b8,#d8aa42 48%,#fff0b8);background-clip:text;-webkit-background-clip:text;color:transparent}
        .gw-access-description{max-width:430px;margin:0 auto;color:#a59d8b;font-size:12px;line-height:1.9}
        .gw-access-points{display:flex;justify-content:center;flex-wrap:wrap;gap:10px;margin-top:30px}
        .gw-access-point{display:flex;align-items:center;gap:7px;padding:9px 12px;border:1px solid rgba(220,180,86,.17);background:rgba(255,255,255,.025);color:#c8bea6;font-size:9px;font-weight:700;letter-spacing:.04em}
        .gw-access-point svg{color:var(--gold)}
        .gw-access-foot{position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:14px;color:#706c60;font-size:9px;letter-spacing:.08em}
        .gw-access-foot span{display:flex;align-items:center;gap:7px}
        .gw-access-foot svg{color:var(--gold)}
        .gw-access-main{position:relative;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:70px clamp(24px,5vw,76px)}
        .gw-access-main:before{content:"";position:absolute;width:330px;height:330px;right:-190px;top:-150px;border-radius:50%;background:rgba(217,173,72,.08);filter:blur(65px);pointer-events:none}
        .gw-access-back{position:absolute;top:30px;left:clamp(24px,5vw,76px);display:inline-flex;align-items:center;gap:8px;color:#8e8879;font-size:10px;font-weight:700;transition:color .2s}
        .gw-access-back:hover{color:var(--gold2)}
        .gw-access-card{position:relative;z-index:1;width:100%;max-width:430px}
        .gw-access-mobile-brand{display:none}
        .gw-access-tag{display:inline-flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid rgba(220,180,86,.23);color:var(--gold2);font-size:8px;font-weight:900;letter-spacing:.18em}
        .gw-access-tag:before{content:"";width:6px;height:6px;border-radius:50%;background:var(--gold);box-shadow:0 0 10px var(--gold)}
        .gw-access-title{margin:23px 0 9px;font:700 clamp(34px,4vw,48px)/1.04 'Space Grotesk';letter-spacing:-.065em;color:#f8f1e2}
        .gw-access-subtitle{margin:0 0 31px;color:#9a9383;font-size:11px;line-height:1.8}

        .gw-access-error{display:flex;align-items:flex-start;gap:9px;padding:12px 14px;margin:0 0 19px;border:1px solid rgba(255,112,93,.28);background:rgba(157,43,34,.12);color:#ffc0b5;font-size:10px;line-height:1.6}
        .gw-access-field{position:relative;margin-bottom:19px}
        .gw-access-label{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;color:#d4cbb7;font-size:9px;font-weight:800;letter-spacing:.13em}
        .gw-access-input-wrap{position:relative}
        .gw-access-input-icon{position:absolute;left:14px;top:50%;transform:translateY(-50%);color:#b18a3d;pointer-events:none}
        .gw-access-input{width:100%;height:53px;padding:0 46px 0 43px;border:1px solid rgba(220,180,86,.2);border-radius:2px;outline:none;background:#10110c;color:#f7efd9;font:600 12px 'DM Sans';transition:border .2s,box-shadow .2s}
        .gw-access-input::placeholder{color:#6e695c;font-weight:500}
        .gw-access-input:focus{border-color:rgba(237,199,111,.8);box-shadow:0 0 0 3px rgba(217,173,72,.08);background:#13140e}
        .gw-access-input.user-id{text-transform:uppercase;letter-spacing:.1em}
        .gw-access-action{position:absolute;right:10px;top:50%;transform:translateY(-50%);display:grid;place-items:center;padding:6px;border:0;background:transparent;color:#9e947d;cursor:pointer}
        .gw-access-action:hover{color:var(--gold2)}
        .gw-access-saved{position:absolute;z-index:15;top:calc(100% + 6px);left:0;right:0;max-height:180px;overflow:auto;padding:6px;border:1px solid rgba(220,180,86,.25);background:#11120d;box-shadow:0 16px 35px rgba(0,0,0,.55)}
        .gw-access-saved button{width:100%;display:flex;align-items:center;gap:9px;padding:11px;border:0;background:transparent;color:#e7dec9;text-align:left;font-size:10px;cursor:pointer}
        .gw-access-saved button:hover{background:rgba(217,173,72,.12);color:var(--gold2)}
        .gw-access-saved svg{color:var(--gold)}
        .gw-access-forgot{color:#9da3bd;font-size:12px;font-weight:500;letter-spacing:0}
        .gw-access-forgot:hover{color:#fff}
        .gw-access-submit{width:100%;height:52px;display:flex;align-items:center;justify-content:center;gap:11px;border:0;border-radius:2px;
          background:linear-gradient(105deg,#f8e9b8,#d8ad4b 53%,#a97625);color:#171104;
          font:900 9px 'DM Sans';letter-spacing:.17em;cursor:pointer;box-shadow:0 10px 28px rgba(211,165,65,.15);transition:transform .2s,filter .2s}
        .gw-access-submit:hover:not(:disabled){transform:translateY(-2px);filter:brightness(1.08)}
        .gw-access-submit:disabled{opacity:.65;cursor:wait}
        .gw-access-divider{display:flex;align-items:center;gap:12px;margin:25px 0;color:#6f695c;font-size:8px;letter-spacing:.15em;text-transform:uppercase}
        .gw-access-divider:before,.gw-access-divider:after{content:"";height:1px;flex:1;background:rgba(220,180,86,.15)}
        .gw-access-register{text-align:center;color:#9b9484;font-size:10px}
        .gw-access-register a{color:var(--gold2);font-weight:800}
        .gw-access-register a:hover{text-decoration:underline}
        .gw-access-security{display:flex;justify-content:center;align-items:center;gap:7px;margin-top:28px;color:#716b5e;font-size:9px;line-height:1.5;text-align:center}
        .gw-access-security svg{flex:none;color:#b38c3e}
        @keyframes gwAccessSpin{to{transform:rotate(360deg)}}
        .gw-access .gw-access-spin{animation:gwAccessSpin 1s linear infinite}
        @media(max-width:900px){
          .gw-access{grid-template-columns:.92fr 1.08fr}
          .gw-access-art{padding:30px 25px}
          .gw-access-main{padding-left:32px;padding-right:32px}
          .gw-access-showcase h1{font-size:45px}
        }
        @media(max-width:680px){
          .gw-access{display:flex;flex-direction:column;min-height:100svh}
          .gw-access-art{display:none}
          .gw-access-main{min-height:100svh;padding:76px 22px 35px}
          .gw-access-back{top:22px;left:22px}
          .gw-access-mobile-brand{display:flex;justify-content:center;margin-bottom:32px}
          .gw-access-mobile-brand a{width:min(225px,68vw);padding:8px 10px;background:#000;border:1px solid rgba(220,180,86,.22)}
          .gw-access-mobile-brand img{display:block;width:100%;height:auto}
          .gw-access-card{max-width:440px}
          .gw-access-title{font-size:39px;margin-top:19px}
          .gw-access-subtitle{margin-bottom:25px}
        }
        @media(max-width:380px){
          .gw-access-main{padding-left:17px;padding-right:17px}
          .gw-access-title{font-size:34px}
          .gw-access-forgot{text-align:right}
        }
        @media(prefers-reduced-motion:reduce){
          .gw-access *,.gw-access *:before,.gw-access *:after{transition-duration:.01ms!important;animation-duration:.01ms!important}
        }

        /* NEXA GLOBAL login — violet cosmic theme */
        .gw-access{
          --gold:#9874ff;--gold2:#e9ddff;--gold3:#5f42c9;--ink:#080617;
          min-height:100vh;background:#080617;color:#f5f1ff;
          background-image:
            radial-gradient(ellipse at 10% 8%,rgba(96,39,190,.5),transparent 40%),
            radial-gradient(ellipse at 94% 92%,rgba(19,155,184,.28),transparent 37%),
            linear-gradient(125deg,#1b1040 0%,#0a071b 55%,#080617 100%);
        }
        .gw-access:before{
          background:
            radial-gradient(ellipse at 16% 25%,rgba(117,55,220,.42),transparent 42%),
            radial-gradient(ellipse at 85% 78%,rgba(27,172,194,.2),transparent 40%),
            radial-gradient(circle at 25% 12%,rgba(255,255,255,.45) 1px,transparent 2px),
            radial-gradient(circle at 70% 22%,rgba(255,255,255,.35) 1px,transparent 2px),
            radial-gradient(circle at 40% 68%,rgba(255,255,255,.28) 1px,transparent 2px);
        }
        .gw-access-art{
          border-right:1px solid rgba(173,145,255,.18);
          background:
            radial-gradient(ellipse at 25% 25%,rgba(85,37,179,.48),transparent 52%),
            radial-gradient(ellipse at 85% 90%,rgba(17,150,177,.22),transparent 43%),
            linear-gradient(145deg,#21104a,#0a071b 72%,#070615);
        }
        .gw-access-art:before{
          width:min(790px,90vw);border-color:rgba(139,111,255,.19);
          box-shadow:0 0 0 34px rgba(139,111,255,.035),0 0 0 85px rgba(139,111,255,.025),0 0 0 145px rgba(139,111,255,.016);
        }
        .gw-access-art:after{
          opacity:.11;
          background-image:radial-gradient(rgba(255,255,255,.8) .7px,transparent .9px);
          background-size:37px 37px;
          mask-image:linear-gradient(to bottom,black,transparent 90%);
        }
        .nexa-access-brand{
          display:flex!important;align-items:center;gap:12px;width:max-content!important;
          max-width:100%;padding:0!important;border:0!important;background:transparent!important;
          color:#f5f1ff;text-decoration:none;
        }
        .nexa-access-mark{
          width:52px;height:52px;display:grid;place-items:center;border-radius:15px;
          border:1px solid rgba(184,158,255,.72);
          background:linear-gradient(145deg,#39216f,#11112d);
          color:#61def5;font:800 29px 'Space Grotesk';
          box-shadow:0 0 28px rgba(116,75,255,.25);
        }
        .nexa-access-mark span{color:#f16acb}
        .nexa-access-word{font:700 24px 'Space Grotesk';letter-spacing:-.045em;white-space:nowrap}
        .nexa-access-word b{color:#a991ff}
        .gw-access-showcase{max-width:620px;margin:45px auto;text-align:left}
        .gw-access-mark{
          width:clamp(190px,25vw,330px);margin:0 auto 25px;
          border:0;background:transparent;box-shadow:none;
        }
        .gw-access-mark:before{
          inset:-25px;border:8px solid rgba(68,214,236,.19);
          border-left-color:rgba(68,214,236,.65);border-bottom-color:rgba(158,111,255,.58);
          transform:rotate(24deg);border-radius:50%;box-shadow:0 0 28px rgba(68,214,236,.2);
        }
        .gw-access-mark:after{inset:-43px;border:1px solid rgba(166,137,255,.3);border-style:solid;transform:rotate(24deg)}
        .gw-access-mark svg{color:#b49aff;filter:drop-shadow(0 0 18px rgba(129,91,255,.55))}
        .gw-access-overline{justify-content:flex-start;color:#a88dff;font-size:10px;letter-spacing:.2em}
        .gw-access-overline:before{display:none}
        .gw-access-overline:after{display:none}
        .gw-access-showcase h1{
          margin:19px 0 15px;font-size:clamp(40px,5vw,66px);line-height:1.02;
          letter-spacing:-.065em;color:#f7f3ff;
        }
        .gw-access-gold{
          background:linear-gradient(100deg,#c5a6ff,#7d8fff);
          background-clip:text;-webkit-background-clip:text;color:transparent;
        }
        .gw-access-description{margin:0;color:#c3badb;font-size:14px;line-height:1.8}
        .gw-access-points{display:grid;justify-content:stretch;gap:11px;margin-top:28px}
        .gw-access-point{
          width:max-content;max-width:100%;gap:13px;padding:10px 14px;
          border:0;background:transparent;color:#eee9ff;font-size:13px;letter-spacing:0;
        }
        .gw-access-point svg{color:#5de1f4;width:19px;height:19px}
        .gw-access-point:nth-child(2) svg{color:#b395ff}
        .gw-access-point:nth-child(3) svg{color:#f16acb}
        .gw-access-foot{color:#8d83aa;font-size:9px}
        .gw-access-foot svg{color:#5de1f4}
        .gw-access-main{
          background:radial-gradient(ellipse at 85% 95%,rgba(17,154,180,.18),transparent 42%);
          padding:70px clamp(24px,5vw,76px);
        }
        .gw-access-main:before{background:rgba(131,86,255,.12)}
        .gw-access-back{color:#aaa1c4}
        .gw-access-card{
          max-width:700px;padding:46px 54px;border:1px solid rgba(170,146,255,.28);
          border-radius:27px;background:rgba(17,17,34,.91);
          box-shadow:0 28px 90px rgba(0,0,0,.42),inset 0 1px rgba(255,255,255,.035);
          backdrop-filter:blur(18px);
        }
        .gw-access-tag{
          padding:8px 12px;border-radius:999px;border-color:rgba(164,139,255,.28);
          color:#cbbaff;font-size:9px;letter-spacing:.13em;background:rgba(119,82,222,.1);
        }
        .gw-access-tag:before{background:#5de1f4;box-shadow:0 0 12px #5de1f4}
        .gw-access-title{margin:0 0 12px;font-size:clamp(36px,4.2vw,50px);line-height:1.08;color:#f6f2ff}
        .gw-access-subtitle{margin-bottom:48px;color:#c1bad2;font-size:16px;line-height:1.6}
        .gw-access-label{display:flex;align-items:center;justify-content:space-between;color:#c4c7d8;font-size:16px;font-weight:600;letter-spacing:0;text-transform:none}
        .gw-access-label-name{color:inherit}
        .gw-access-input-icon{display:none}
        .gw-access-input{
          height:82px;padding-left:24px;border:1px solid rgba(191,180,220,.16);
          border-radius:24px;background:#0c0d19;color:#f7f3ff;font-size:18px;
        }
        .gw-access-input::placeholder{color:#898ba5}
        .gw-access-input:focus{
          border-color:rgba(153,120,255,.8);box-shadow:0 0 0 4px rgba(132,94,255,.12);background:#101020;
        }
        .gw-access-action{color:#a8a0bd}
        .gw-access-saved{border-color:rgba(164,139,255,.28);border-radius:13px;background:#111126}
        .gw-access-saved button{color:#e8e1fb}
        .gw-access-saved button:hover{background:rgba(132,94,255,.15);color:#fff}
        .gw-access-saved svg{color:#5de1f4}
        .gw-access-controls{margin:5px 0 26px}
        .gw-access-remember{color:#c0b8d2;font-size:11px}
        .gw-access-remember input{accent-color:#8060f4}
        .gw-access-forgot{color:#b79eff;font-size:11px}
        .gw-access-submit{
          height:84px;border:1px solid rgba(198,181,255,.42);border-radius:24px;
          background:linear-gradient(110deg,#8962ff,#5b3de3);color:#fff;
          font:700 18px 'DM Sans';letter-spacing:0;
          box-shadow:0 12px 32px rgba(99,65,224,.3),inset 0 1px rgba(255,255,255,.2);
        }
        .gw-access-submit:hover:not(:disabled){filter:brightness(1.1)}
        .gw-access-divider{color:#8981a0}
        .gw-access-divider:before,.gw-access-divider:after{background:rgba(166,139,255,.18)}
        .gw-access-register{color:#aaa2bd;font-size:12px}
        .gw-access-register a{color:#b59aff}
        .gw-access-security{color:#9189a8;font-size:10px}
        .gw-access-security svg{color:#5de1f4}
        .gw-access-error{border-radius:12px}
        @media(max-width:900px){
          .gw-access{grid-template-columns:minmax(0,.9fr) minmax(390px,1.1fr)}
          .gw-access-card{padding:34px 30px}
          .gw-access-showcase h1{font-size:clamp(38px,5vw,52px)}
        }
        @media(max-width:680px){
          .gw-access{display:flex;flex-direction:column;min-height:100svh}
          .gw-access-art{display:none}
          .gw-access-main{min-height:100svh;padding:76px 20px 35px}
          .gw-access-back{top:22px;left:21px}
          .gw-access-mobile-brand{display:flex;justify-content:center;margin-bottom:30px}
          .nexa-access-mark{width:44px;height:44px;font-size:25px;border-radius:13px}
          .nexa-access-word{font-size:21px}
          .gw-access-card{max-width:560px;padding:34px 28px;border-radius:23px}
          .gw-access-title{font-size:39px;margin-top:19px}
          .gw-access-subtitle{font-size:13px;margin-bottom:27px}
          .gw-access-input{height:64px;font-size:16px;padding-left:20px;border-radius:20px}
          .gw-access-submit{height:64px}
          .gw-access-subtitle{font-size:14px;margin-bottom:38px}
          .gw-access-label{font-size:14px}
          .gw-access-forgot{font-size:12px}
        }
        @media(max-width:380px){
          .gw-access-main{padding-left:14px;padding-right:14px}
          .gw-access-card{padding:26px 18px}
          .gw-access-title{font-size:34px}
          .gw-access-forgot{text-align:right}
        }

        /* Final responsive refinements for phones and tablets */
        .gw-access-main{min-width:0;}
        .gw-access-card{min-width:0;}
        .gw-access-input{min-width:0;}
        @media(max-width:1024px){
          .gw-access{grid-template-columns:minmax(0,1fr) minmax(360px,.95fr)}
          .gw-access-art{padding:28px 24px}
          .gw-access-main{padding-left:28px;padding-right:28px}
          .gw-access-card{padding:34px 30px}
        }
        @media(max-width:680px){
          .gw-access{display:flex;flex-direction:column;width:100%;min-height:100vh;min-height:100svh;overflow-x:hidden}
          .gw-access-art{display:none}
          .gw-access-main{width:100%;min-height:100vh;min-height:100svh;align-items:flex-start;justify-content:center;padding:76px 18px 30px}
          .gw-access-back{top:20px;left:18px;font-size:11px}
          .gw-access-card{width:100%;max-width:460px;margin:auto;padding:25px 21px;border-radius:22px}
          .gw-access-mobile-brand{margin-bottom:24px}
          .nexa-access-mark{width:40px;height:40px;font-size:23px;border-radius:12px}
          .nexa-access-word{font-size:19px}
          .gw-access-title{margin:4px 0 8px;font-size:clamp(32px,9vw,39px);line-height:1.08}
          .gw-access-subtitle{margin:0 0 25px;font-size:13px;line-height:1.65}
          .gw-access-field{margin-bottom:17px}
          .gw-access-label{font-size:12px;margin-bottom:8px}
          .gw-access-input{height:58px;padding:0 48px 0 17px;border-radius:15px;font-size:16px}
          .gw-access-action{right:9px;padding:8px}
          .gw-access-saved{max-height:150px;border-radius:12px}
          .gw-access-submit{height:59px;border-radius:15px;font-size:15px}
          .gw-access-divider{margin:22px 0 15px}
          .gw-access-register{font-size:11px;line-height:1.7}
          .gw-access-security{margin-top:20px;font-size:9px;line-height:1.6}
          .gw-access-error{font-size:11px;padding:11px;border-radius:11px}
        }
        @media(max-width:380px){
          .gw-access-main{padding:70px 13px 22px}
          .gw-access-card{padding:22px 16px;border-radius:19px}
          .gw-access-mobile-brand{margin-bottom:20px}
          .gw-access-input{height:55px;font-size:16px}
          .gw-access-submit{height:56px}
          .gw-access-security{align-items:flex-start;text-align:left}
        }
        @media(max-height:700px) and (max-width:680px){
          .gw-access-main{align-items:flex-start;padding-top:65px}
          .gw-access-card{margin:0 auto}
          .gw-access-mobile-brand{margin-bottom:16px}
          .gw-access-subtitle{margin-bottom:18px}
          .gw-access-security{margin-top:14px}
        }

      `}</style>

      <aside className="gw-access-art">
        <Link to="/" className="gw-access-brand nexa-access-brand" aria-label="Nexa Global home">
          <span className="nexa-access-mark">N<span>.</span></span>
          <span className="nexa-access-word">NEXA <b>GLOBAL</b></span>
        </Link>

        <div className="gw-access-showcase">
          <div className="gw-access-mark nexa-login-planet-wrap">
            <div className="nexa-login-orbit"></div>
            <div className="nexa-login-planet"></div>
          </div>
          <div className="gw-access-overline">THE NEXA GLOBAL EXPERIENCE</div>
          <h1>YOUR ACCOUNT,<br/><span className="gw-access-gold">IN A NEW DIMENSION.</span></h1>
          <p className="gw-access-description">
            Your Nexa Global account starts here. Sign in with your User ID and password to continue.
          </p>
          <div className="gw-access-points">
            <span className="gw-access-point"><ShieldCheck size={13}/> Account access</span>
            <span className="gw-access-point"><Globe2 size={13}/> Connected platform</span>
            <span className="gw-access-point"><Sparkles size={13}/> Your account, at a glance</span>
          </div>
        </div>

        <div className="gw-access-foot">
          <span><Fingerprint size={13}/> DEVICE-AWARE SIGN IN</span>
          <span>NEXA GLOBAL · YOUR WORLD, CONNECTED</span>
        </div>
      </aside>

      <main className="gw-access-main">
        <Link to="/" className="gw-access-back">← <span>Back to home</span></Link>

        <section className="gw-access-card">
          <div className="gw-access-mobile-brand">
            <Link to="/" className="nexa-access-brand" aria-label="Nexa Global home">
              <span className="nexa-access-mark">N<span>.</span></span>
              <span className="nexa-access-word">NEXA <b>GLOBAL</b></span>
            </Link>
          </div>

          <h2 className="gw-access-title">Welcome back</h2>
          <p className="gw-access-subtitle">
            Sign in with your User ID and password.
          </p>

          {error && (
            <div className="gw-access-error" role="alert">
              <AlertCircle size={15} style={{flex:"none",marginTop:1}}/>
              <span>{error}</span>
              <button type="button" aria-label="Dismiss error" onClick={() => setError("")}
                style={{marginLeft:"auto",border:0,background:"transparent",color:"inherit",cursor:"pointer",padding:0}}>
                <X size={14}/>
              </button>
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="gw-access-field" ref={userFieldRef}>
              <label className="gw-access-label" htmlFor="gw-user-id">User ID</label>
              <div className="gw-access-input-wrap">
                <UserRound className="gw-access-input-icon" size={16}/>
                <input id="gw-user-id" className="gw-access-input user-id" type="text"
                  placeholder="Enter your User ID" value={userId}
                  onChange={(event) => {setUserId(event.target.value.toUpperCase());setError("");}}
                  onFocus={() => setDropdownOpen(true)} autoComplete="username" required/>
                {savedUsers.length > 0 && (
                  <button className="gw-access-action" type="button" aria-label="Show saved accounts"
                    onClick={() => setDropdownOpen((value) => !value)}>
                    <ChevronDown size={16}/>
                  </button>
                )}
              </div>
              {hasSavedMatches && (
                <div className="gw-access-saved">
                  {filteredUsers.map((item) => (
                    <button type="button" key={item.id} onClick={() => handleUserSelect(item.id)}>
                      <UserRound size={14}/> {item.id}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="gw-access-field">
              <label className="gw-access-label" htmlFor="gw-password">
                <span className="gw-access-label-name">Password</span>
                <Link className="gw-access-forgot" to="/forgot-password">Forgot password?</Link>
              </label>
              <div className="gw-access-input-wrap">
                <KeyRound className="gw-access-input-icon" size={16}/>
                <input id="gw-password" className="gw-access-input" type={showPassword ? "text" : "password"}
                  placeholder="Password" value={password}
                  onChange={(event) => {setPassword(event.target.value);setError("");}}
                  autoComplete="current-password" required/>
                <button className="gw-access-action" type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((value) => !value)}>
                  {showPassword ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </div>
            </div>


            <button className="gw-access-submit" type="submit" disabled={loading}>
              {loading ? <><LoaderCircle size={16} className="gw-access-spin"/> VERIFYING DETAILS…</> :
                <>Sign in <ArrowRight size={20}/></>}
            </button>
          </form>

          <div className="gw-access-divider">NEW TO NEXA GLOBAL?</div>
          <p className="gw-access-register">New to Nexa Global? <Link to="/register">Create an account <ArrowUpRight size={13} style={{verticalAlign:"middle"}}/></Link></p>
          <div className="gw-access-security">
            <LockKeyhole size={13}/> Never share your password or transaction credentials with anyone.
          </div>
        </section>
      </main>
    </div>
  );
};

export default UserLogin;
