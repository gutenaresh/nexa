import React, { useEffect, useRef, useState } from "react";
import api from "../../api/axios";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CircleAlert,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const redirectTimer = useRef(null);

  useEffect(() => {
    return () => {
      if (redirectTimer.current) window.clearTimeout(redirectTimer.current);
    };
  }, []);

  const handleReset = async (e) => {
    e.preventDefault();
    if (loading || message) return;

    setError("");
    setMessage("");

    if (!token) {
      setError("This password reset link is invalid or incomplete.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The passwords do not match. Please check both fields.");
      return;
    }
    if (newPassword.length < 6) {
      setError("Please choose a password with at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post(
        `/auth/reset-password/${encodeURIComponent(token)}`,
        { newPassword }
      );
      setMessage(res.data.message || "Your password has been reset successfully.");
      redirectTimer.current = window.setTimeout(() => navigate("/login", { replace: true }), 3000);
    } catch (err) {
      setError(err.response?.data?.message || "Invalid or expired token. Request a new reset link.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="gw-reset">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@400;500;600;700&display=swap');
        .gw-reset{
          --gold:#d8ad4b;--gold-light:#ffedb4;--gold-deep:#98691f;
          min-height:100vh;display:grid;grid-template-columns:1fr 1fr;position:relative;
          overflow:hidden;isolation:isolate;background:#040503;color:#f5edda;
          font-family:'DM Sans',sans-serif
        }
        .gw-reset *{box-sizing:border-box}
        .gw-reset a{text-decoration:none}
        .gw-reset:before{content:"";position:absolute;z-index:-1;inset:0;pointer-events:none;
          background:radial-gradient(ellipse at 10% 10%,rgba(210,160,52,.13),transparent 34rem),
          radial-gradient(ellipse at 90% 90%,rgba(210,160,52,.1),transparent 30rem)}
        .gw-reset-art{position:relative;min-height:100vh;display:flex;flex-direction:column;justify-content:space-between;
          padding:38px clamp(25px,5vw,75px);border-right:1px solid rgba(220,180,86,.2);
          background:linear-gradient(145deg,#12120d 0%,#080906 58%,#040503 100%);overflow:hidden}
        .gw-reset-art:before{content:"";position:absolute;width:590px;aspect-ratio:1;left:50%;top:52%;
          transform:translate(-50%,-50%);border:1px solid rgba(226,187,91,.2);border-radius:50%;
          box-shadow:0 0 0 30px rgba(226,187,91,.025),0 0 0 75px rgba(226,187,91,.018),0 0 0 125px rgba(226,187,91,.012)}
        .gw-reset-art:after{content:"";position:absolute;inset:0;pointer-events:none;opacity:.1;
          background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);
          background-size:56px 56px;mask-image:linear-gradient(to bottom,black,transparent 90%)}
        .gw-reset-logo{position:relative;z-index:2;display:block;width:min(260px,60vw);padding:10px 13px;background:#000;border:1px solid rgba(220,180,86,.25)}
        .gw-reset-logo img{display:block;width:100%;height:auto;object-fit:contain}
        .gw-reset-art-center{position:relative;z-index:2;max-width:530px;margin:45px auto;text-align:center}
        .gw-reset-emblem{width:190px;aspect-ratio:1;margin:0 auto 35px;display:grid;place-items:center;position:relative;
          border:1px solid rgba(239,207,128,.55);border-radius:50%;background:radial-gradient(circle at 40% 30%,#302511,#11120d 66%,#070805);
          box-shadow:0 0 75px rgba(213,164,53,.15),inset 0 0 45px rgba(213,164,53,.12)}
        .gw-reset-emblem:before,.gw-reset-emblem:after{content:"";position:absolute;inset:-14px;border:1px solid rgba(224,184,83,.23);border-radius:50%}
        .gw-reset-emblem:after{inset:-34px;border-style:dashed;opacity:.6}
        .gw-reset-emblem svg{color:var(--gold-light);filter:drop-shadow(0 0 17px rgba(231,195,109,.35))}
        .gw-reset-kicker{color:var(--gold);font-size:9px;font-weight:900;letter-spacing:.24em;text-transform:uppercase}
        .gw-reset-art h1{margin:18px 0 15px;color:#f7edda;font:700 clamp(38px,5vw,62px)/1 'Space Grotesk';letter-spacing:-.07em}
        .gw-reset-gold{background:linear-gradient(105deg,#fff0b7,#d9ad48 48%,#fff0b7);background-clip:text;-webkit-background-clip:text;color:transparent}
        .gw-reset-art-copy{max-width:390px;margin:0 auto;color:#a49b88;font-size:12px;line-height:1.9}
        .gw-reset-art-foot{position:relative;z-index:2;display:flex;justify-content:space-between;gap:12px;color:#746d5e;font-size:9px}
        .gw-reset-art-foot span{display:flex;align-items:center;gap:7px}
        .gw-reset-art-foot svg{color:var(--gold)}
        .gw-reset-main{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:70px clamp(22px,5vw,76px);position:relative}
        .gw-reset-back{position:absolute;top:29px;left:clamp(22px,5vw,76px);display:inline-flex;align-items:center;gap:8px;color:#938a78;font-size:10px;font-weight:700}
        .gw-reset-back:hover{color:var(--gold-light)}
        .gw-reset-card{width:100%;max-width:430px}
        .gw-reset-mobile-logo{display:none}
        .gw-reset-tag{display:inline-flex;align-items:center;gap:8px;padding:8px 11px;border:1px solid rgba(220,180,86,.23);color:var(--gold-light);font-size:8px;font-weight:900;letter-spacing:.18em}
        .gw-reset-tag:before{content:"";width:6px;height:6px;border-radius:50%;background:var(--gold);box-shadow:0 0 10px var(--gold)}
        .gw-reset-title{margin:22px 0 10px;color:#f8f0df;font:700 clamp(34px,4vw,47px)/1.04 'Space Grotesk';letter-spacing:-.065em}
        .gw-reset-subtitle{margin:0 0 27px;color:#9d9584;font-size:11px;line-height:1.85}
        .gw-reset-alert{display:flex;align-items:flex-start;gap:9px;padding:12px 14px;margin-bottom:18px;border-radius:2px;font-size:10px;line-height:1.65}
        .gw-reset-alert.error{border:1px solid rgba(255,111,96,.28);background:rgba(160,42,34,.12);color:#ffc0b6}
        .gw-reset-alert.success{border:1px solid rgba(218,183,93,.34);background:rgba(216,173,75,.1);color:#f1dda7}
        .gw-reset-field{margin-bottom:19px}
        .gw-reset-label{display:block;margin-bottom:9px;color:#d6cbb3;font-size:9px;font-weight:800;letter-spacing:.13em}
        .gw-reset-input-wrap{position:relative}
        .gw-reset-input-icon{position:absolute;left:14px;top:50%;transform:translateY(-50%);color:#b18a3d;pointer-events:none}
        .gw-reset-input{width:100%;height:53px;padding:0 47px 0 43px;border:1px solid rgba(220,180,86,.22);border-radius:2px;outline:none;background:#10110c;color:#f8efd9;font:500 12px 'DM Sans';transition:border .2s,box-shadow .2s}
        .gw-reset-input::placeholder{color:#6d685b}
        .gw-reset-input:focus{border-color:rgba(237,199,111,.8);box-shadow:0 0 0 3px rgba(217,173,72,.08)}
        .gw-reset-eye{position:absolute;right:10px;top:50%;transform:translateY(-50%);display:grid;place-items:center;padding:6px;border:0;background:transparent;color:#9e947d;cursor:pointer}
        .gw-reset-eye:hover{color:var(--gold-light)}
        .gw-reset-hint{margin:7px 0 0 2px;color:#766f60;font-size:9px;line-height:1.6}
        .gw-reset-submit{width:100%;height:52px;display:flex;align-items:center;justify-content:center;gap:10px;margin-top:6px;border:0;border-radius:2px;
          background:linear-gradient(105deg,#f8e9b8,#d8ad4b 53%,#a97625);color:#171104;font:900 9px 'DM Sans';letter-spacing:.16em;cursor:pointer;
          box-shadow:0 10px 28px rgba(211,165,65,.15);transition:transform .2s,filter .2s}
        .gw-reset-submit:hover:not(:disabled){transform:translateY(-2px);filter:brightness(1.08)}
        .gw-reset-submit:disabled{opacity:.65;cursor:wait}
        .gw-reset-bottom{margin:25px 0 0;text-align:center;color:#928a79;font-size:10px;line-height:1.8}
        .gw-reset-bottom a{color:var(--gold-light);font-weight:800}
        .gw-reset-bottom a:hover{text-decoration:underline}
        .gw-reset-security{display:flex;justify-content:center;align-items:center;gap:7px;margin-top:25px;color:#706a5d;font-size:9px}
        .gw-reset-security svg{color:#b18a3d}
        @keyframes gwResetSpin{to{transform:rotate(360deg)}}
        .gw-reset .gw-reset-spin{animation:gwResetSpin 1s linear infinite}
        @media(max-width:760px){
          .gw-reset{grid-template-columns:1fr}
          .gw-reset-art{display:none}
          .gw-reset-main{min-height:100svh;padding:80px 22px 38px}
          .gw-reset-back{top:22px;left:22px}
          .gw-reset-mobile-logo{display:flex;justify-content:center;margin-bottom:34px}
          .gw-reset-mobile-logo a{width:min(220px,68vw);padding:8px 11px;background:#000;border:1px solid rgba(220,180,86,.22)}
          .gw-reset-mobile-logo img{display:block;width:100%;height:auto}
          .gw-reset-title{font-size:39px}
        }
        @media(max-width:380px){
          .gw-reset-main{padding-left:17px;padding-right:17px}
          .gw-reset-title{font-size:34px}
        }
        @media(prefers-reduced-motion:reduce){
          .gw-reset *,.gw-reset *:before,.gw-reset *:after{transition-duration:.01ms!important;animation-duration:.01ms!important}
        }
        /* NEXA GLOBAL violet-cosmic theme + responsive refinements */
        .gw-reset{
          --gold:#9874ff;--gold-light:#e9ddff;--gold-deep:#5f42c9;
          min-height:100vh;min-height:100svh;
          background:
            radial-gradient(ellipse at 10% 8%,rgba(96,39,190,.42),transparent 42%),
            radial-gradient(ellipse at 94% 92%,rgba(19,155,184,.22),transparent 40%),
            linear-gradient(125deg,#1b1040 0%,#0a071b 55%,#080617 100%);
          color:#f5f1ff;
        }
        .gw-reset:before{
          background:
            radial-gradient(ellipse at 16% 25%,rgba(117,55,220,.30),transparent 42%),
            radial-gradient(ellipse at 85% 78%,rgba(27,172,194,.16),transparent 40%),
            radial-gradient(circle at 25% 12%,rgba(255,255,255,.42) 1px,transparent 2px),
            radial-gradient(circle at 70% 22%,rgba(255,255,255,.30) 1px,transparent 2px);
        }
        .gw-reset-art{
          border-right-color:rgba(173,145,255,.18);
          background:
            radial-gradient(ellipse at 25% 25%,rgba(85,37,179,.42),transparent 52%),
            radial-gradient(ellipse at 85% 90%,rgba(17,150,177,.18),transparent 43%),
            linear-gradient(145deg,#21104a,#0a071b 72%,#070615);
        }
        .gw-reset-art:before{
          border-color:rgba(139,111,255,.19);
          box-shadow:0 0 0 30px rgba(139,111,255,.035),0 0 0 75px rgba(139,111,255,.025),0 0 0 125px rgba(139,111,255,.016);
        }
        .gw-reset-art:after{
          opacity:.11;background-image:radial-gradient(rgba(255,255,255,.8) .7px,transparent .9px);
          background-size:37px 37px;
        }
        .gw-reset-emblem{
          border:1px solid rgba(184,158,255,.55);
          background:radial-gradient(circle at 40% 30%,#39216f,#171331 66%,#090719);
          box-shadow:0 0 75px rgba(116,75,255,.22),inset 0 0 45px rgba(129,91,255,.16);
        }
        .gw-reset-emblem:before,.gw-reset-emblem:after{border-color:rgba(139,111,255,.3)}
        .gw-reset-emblem svg{color:#b49aff;filter:drop-shadow(0 0 17px rgba(129,91,255,.45))}
        .gw-reset-kicker{color:#a88dff}
        .gw-reset-art h1{color:#f7f3ff}
        .gw-reset-gold{
          background:linear-gradient(100deg,#c5a6ff,#7d8fff);
          background-clip:text;-webkit-background-clip:text;color:transparent;
        }
        .gw-reset-art-copy{color:#c3badb}
        .gw-reset-art-foot{color:#8d83aa}
        .gw-reset-art-foot svg{color:#5de1f4}
        .gw-reset-main{
          background:radial-gradient(ellipse at 85% 95%,rgba(17,154,180,.14),transparent 42%);
          padding:70px clamp(22px,5vw,76px);
        }
        .gw-reset-back{color:#aaa1c4}
        .gw-reset-back:hover{color:#e9ddff}
        .gw-reset-card{
          max-width:560px;padding:44px 48px;border:1px solid rgba(170,146,255,.27);
          border-radius:26px;background:rgba(17,17,34,.88);
          box-shadow:0 28px 90px rgba(0,0,0,.40),inset 0 1px rgba(255,255,255,.035);
          backdrop-filter:blur(18px);
        }
        .gw-reset-tag{
          border:1px solid rgba(164,139,255,.28);border-radius:999px;
          color:#cbbaff;background:rgba(119,82,222,.1);letter-spacing:.13em;
        }
        .gw-reset-tag:before{background:#5de1f4;box-shadow:0 0 12px #5de1f4}
        .gw-reset-title{color:#f6f2ff}
        .gw-reset-subtitle{color:#c1bad2;font-size:14px;line-height:1.75}
        .gw-reset-label{color:#d4d0e3;font-size:12px;letter-spacing:.04em}
        .gw-reset-input-icon{color:#9d82ff}
        .gw-reset-input{
          height:64px;padding-left:20px;border:1px solid rgba(191,180,220,.18);
          border-radius:17px;background:#0c0d19;color:#f7f3ff;font-size:15px;
        }
        .gw-reset-input:focus{
          border-color:rgba(153,120,255,.8);box-shadow:0 0 0 4px rgba(132,94,255,.12);background:#101020;
        }
        .gw-reset-eye{color:#aaa0c5;min-width:40px;min-height:40px}
        .gw-reset-eye:hover{color:#e9ddff}
        .gw-reset-hint{color:#9890ad;font-size:11px}
        .gw-reset-alert{border-radius:12px;font-size:12px;padding:13px 15px}
        .gw-reset-alert.error{border-color:rgba(255,111,120,.3);background:rgba(160,42,70,.13);color:#ffc4cb}
        .gw-reset-alert.success{border-color:rgba(93,225,244,.3);background:rgba(33,155,176,.1);color:#b8f4fa}
        .gw-reset-submit{
          min-height:64px;height:auto;padding:14px 18px;border:1px solid rgba(198,181,255,.35);
          border-radius:17px;background:linear-gradient(110deg,#8962ff,#5b3de3);color:#fff;
          font:700 14px 'DM Sans';letter-spacing:.04em;
          box-shadow:0 12px 32px rgba(99,65,224,.28),inset 0 1px rgba(255,255,255,.2);
        }
        .gw-reset-submit:hover:not(:disabled){filter:brightness(1.1);transform:translateY(-1px)}
        .gw-reset-bottom{color:#aaa2bd;font-size:12px}
        .gw-reset-bottom a{color:#b59aff}
        .gw-reset-security{color:#9189a8;font-size:11px}
        .gw-reset-security svg{color:#5de1f4}
        @media(max-width:760px){
          .gw-reset{display:flex;flex-direction:column;min-height:100svh}
          .gw-reset-art{display:none}
          .gw-reset-main{min-height:100svh;padding:76px 20px 34px;align-items:center}
          .gw-reset-back{top:21px;left:20px;font-size:12px}
          .gw-reset-mobile-logo{display:flex;justify-content:center;margin-bottom:25px}
          .gw-reset-mobile-logo a{
            display:block;width:min(220px,68vw);padding:10px 13px;text-align:center;
            border:1px solid rgba(164,139,255,.25);border-radius:14px;
            background:rgba(12,10,30,.8);
          }
          .gw-reset-mobile-logo img{display:block;width:100%;height:auto}
          .gw-reset-card{max-width:520px;padding:30px 25px;border-radius:23px}
          .gw-reset-title{font-size:clamp(34px,9vw,42px);margin-top:19px}
          .gw-reset-subtitle{font-size:13px;margin-bottom:24px}
          .gw-reset-field{margin-bottom:17px}
          .gw-reset-label{font-size:12px}
          .gw-reset-input{height:58px;font-size:16px;border-radius:15px}
          .gw-reset-submit{min-height:60px;border-radius:15px;font-size:13px}
          .gw-reset-security{margin-top:20px;text-align:center;line-height:1.5}
        }
        @media(max-width:380px){
          .gw-reset-main{padding:72px 14px 25px}
          .gw-reset-card{padding:25px 18px;border-radius:19px}
          .gw-reset-mobile-logo{margin-bottom:20px}
          .gw-reset-tag{font-size:7px;letter-spacing:.09em}
          .gw-reset-title{font-size:33px}
          .gw-reset-input{height:56px}
          .gw-reset-submit{min-height:58px;font-size:12px}
        }
        @media(prefers-reduced-motion:reduce){
          .gw-reset *,.gw-reset *:before,.gw-reset *:after{scroll-behavior:auto!important;transition:none!important;animation:none!important}
        }
      `}
      </style>

      <aside className="gw-reset-art">
        <Link to="/" className="gw-reset-logo" aria-label="NEXA GLobal home">
          <img src="/global-wealth-logo.png" alt="NEXA GLobal"/>
        </Link>
        <div className="gw-reset-art-center">
          <div className="gw-reset-emblem"><KeyRound size={72} strokeWidth={1.1}/></div>
          <div className="gw-reset-kicker">SECURE PASSWORD UPDATE</div>
          <h1>A FRESH START.<br/><span className="gw-reset-gold">A SECURE SIGN-IN.</span></h1>
          <p className="gw-reset-art-copy">
            Choose a new password for your NEXA GLobal account and keep your member access protected.
          </p>
        </div>
        <div className="gw-reset-art-foot">
          <span><ShieldCheck size={13}/> ACCOUNT SECURITY</span>
          <span>NEXA GLobal</span>
        </div>
      </aside>

      <main className="gw-reset-main">
        <Link to="/login" className="gw-reset-back"><ArrowLeft size={14}/> Back to login</Link>
        <section className="gw-reset-card">
          <div className="gw-reset-mobile-logo">
            <Link to="/" aria-label="NEXA GLobal home">
              <img src="/global-wealth-logo.png" alt="NEXA GLobal"/>
            </Link>
          </div>

          <div className="gw-reset-tag">PASSWORD RESET · MEMBER SECURITY</div>
          <h2 className="gw-reset-title">Create a new<br/><span className="gw-reset-gold">password.</span></h2>
          <p className="gw-reset-subtitle">
            Set a new password for your account. Use a strong password that you do not use on other websites.
          </p>

          {error && (
            <div className="gw-reset-alert error" role="alert">
              <CircleAlert size={15} style={{flex:"none",marginTop:1}}/><span>{error}</span>
            </div>
          )}
          {message && (
            <div className="gw-reset-alert success" role="status">
              <BadgeCheck size={16} style={{flex:"none",marginTop:1}}/>
              <span>{message}<br/><small>Redirecting to member login in 3 seconds…</small></span>
            </div>
          )}

          {!message && (
            <form onSubmit={handleReset}>
              <div className="gw-reset-field">
                <label className="gw-reset-label" htmlFor="gw-new-password">NEW PASSWORD</label>
                <div className="gw-reset-input-wrap">
                  <LockKeyhole className="gw-reset-input-icon" size={16}/>
                  <input
                    id="gw-new-password"
                    className="gw-reset-input"
                    type={showNewPassword ? "text" : "password"}
                    placeholder="Enter your new password"
                    value={newPassword}
                    onChange={(e) => {setNewPassword(e.target.value);setError("");}}
                    autoComplete="new-password"
                    required
                  />
                  <button className="gw-reset-eye" type="button" aria-label={showNewPassword ? "Hide new password" : "Show new password"} onClick={() => setShowNewPassword((v) => !v)}>
                    {showNewPassword ? <EyeOff size={16}/> : <Eye size={16}/>}
                  </button>
                </div>
                <p className="gw-reset-hint">Use at least 6 characters and avoid reusing an old password.</p>
              </div>

              <div className="gw-reset-field">
                <label className="gw-reset-label" htmlFor="gw-confirm-password">CONFIRM NEW PASSWORD</label>
                <div className="gw-reset-input-wrap">
                  <LockKeyhole className="gw-reset-input-icon" size={16}/>
                  <input
                    id="gw-confirm-password"
                    className="gw-reset-input"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Enter your password again"
                    value={confirmPassword}
                    onChange={(e) => {setConfirmPassword(e.target.value);setError("");}}
                    autoComplete="new-password"
                    required
                  />
                  <button className="gw-reset-eye" type="button" aria-label={showConfirmPassword ? "Hide confirmation password" : "Show confirmation password"} onClick={() => setShowConfirmPassword((v) => !v)}>
                    {showConfirmPassword ? <EyeOff size={16}/> : <Eye size={16}/>}
                  </button>
                </div>
              </div>

              <button className="gw-reset-submit" type="submit" disabled={loading}>
                {loading ? <><LoaderCircle size={16} className="gw-reset-spin"/> SAVING NEW PASSWORD…</> : <>UPDATE PASSWORD <ArrowRight size={16}/></>}
              </button>
            </form>
          )}

          <p className="gw-reset-bottom">
            Need to return instead? <Link to="/login">Go to member login</Link>
          </p>
          <div className="gw-reset-security"><ShieldCheck size={13}/> Never share your password with anyone.</div>
        </section>
      </main>
    </div>
  );
};

export default ResetPassword;
