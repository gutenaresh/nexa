import React, { useEffect, useMemo, useRef, useState } from "react";
import api from "../../api/axios";
import { useNavigate, Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  Copy,
  ChevronDown,
  CircleAlert,
  Globe2,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
  Wallet,
  X,
  Eye,
  EyeOff,
  LoaderCircle,
} from "lucide-react";

const nexaDialCodes = [
  { name: "India", dial: "+91", flag: "🇮🇳" },
  { name: "United States", dial: "+1", flag: "🇺🇸" },
  { name: "United Kingdom", dial: "+44", flag: "🇬🇧" },
  { name: "United Arab Emirates", dial: "+971", flag: "🇦🇪" },
  { name: "Saudi Arabia", dial: "+966", flag: "🇸🇦" },
  { name: "Canada", dial: "+1", flag: "🇨🇦" },
  { name: "Australia", dial: "+61", flag: "🇦🇺" },
  { name: "Pakistan", dial: "+92", flag: "🇵🇰" },
  { name: "Bangladesh", dial: "+880", flag: "🇧🇩" },
  { name: "Nepal", dial: "+977", flag: "🇳🇵" },
  { name: "Sri Lanka", dial: "+94", flag: "🇱🇰" },
  { name: "Singapore", dial: "+65", flag: "🇸🇬" },
  { name: "Malaysia", dial: "+60", flag: "🇲🇾" },
  { name: "Nigeria", dial: "+234", flag: "🇳🇬" },
  { name: "South Africa", dial: "+27", flag: "🇿🇦" },
  { name: "Germany", dial: "+49", flag: "🇩🇪" },
  { name: "France", dial: "+33", flag: "🇫🇷" },
  { name: "Italy", dial: "+39", flag: "🇮🇹" },
  { name: "Spain", dial: "+34", flag: "🇪🇸" },
  { name: "Japan", dial: "+81", flag: "🇯🇵" },
  { name: "China", dial: "+86", flag: "🇨🇳" },
  { name: "Turkey", dial: "+90", flag: "🇹🇷" },
  { name: "Qatar", dial: "+974", flag: "🇶🇦" },
  { name: "Kuwait", dial: "+965", flag: "🇰🇼" },
  { name: "Oman", dial: "+968", flag: "🇴🇲" },
  { name: "Bahrain", dial: "+973", flag: "🇧🇭" },
  { name: "Russia", dial: "+7", flag: "🇷🇺" },
  { name: "Brazil", dial: "+55", flag: "🇧🇷" },
  { name: "Mexico", dial: "+52", flag: "🇲🇽" },
  { name: "Indonesia", dial: "+62", flag: "🇮🇩" },
  { name: "Thailand", dial: "+66", flag: "🇹🇭" },
];

const countryList = [
    "Afghanistan", "Albania", "Algeria", "Andorra", "Angola", "Antigua and Barbuda", "Argentina", "Armenia", "Australia", "Austria", "Azerbaijan",
    "Bahamas", "Bahrain", "Bangladesh", "Barbados", "Belarus", "Belgium", "Belize", "Benin", "Bhutan", "Bolivia", "Bosnia and Herzegovina", "Botswana", "Brazil", "Brunei", "Bulgaria", "Burkina Faso", "Burundi",
    "Côte d'Ivoire", "Cabo Verde", "Cambodia", "Cameroon", "Canada", "Central African Republic", "Chad", "Chile", "China", "Colombia", "Comoros", "Congo", "Costa Rica", "Croatia", "Cuba", "Cyprus", "Czech Republic",
    "Democratic Republic of the Congo", "Denmark", "Djibouti", "Dominica", "Dominican Republic", "Ecuador", "Egypt", "El Salvador", "Equatorial Guinea", "Eritrea", "Estonia", "Eswatini", "Ethiopia",
    "Fiji", "Finland", "France", "Gabon", "Gambia", "Georgia", "Germany", "Ghana", "Greece", "Grenada", "Guatemala", "Guinea", "Guinea-Bissau", "Guyana",
    "Haiti", "Holy See", "Honduras", "Hungary", "Iceland", "India", "Indonesia", "Iran", "Iraq", "Ireland", "Israel", "Italy", "Jamaica", "Japan", "Jordan",
    "Kazakhstan", "Kenya", "Kiribati", "Kuwait", "Kyrgyzstan", "Laos", "Latvia", "Lebanon", "Lesotho", "Liberia", "Libya", "Liechtenstein", "Lithuania", "Luxembourg",
    "Madagascar", "Malawi", "Malaysia", "Maldives", "Mali", "Malta", "Marshall Islands", "Mauritania", "Mauritius", "Mexico", "Micronesia", "Moldova", "Monaco", "Mongolia", "Montenegro", "Morocco", "Mozambique", "Myanmar",
    "Namibia", "Nauru", "Nepal", "Netherlands", "New Zealand", "Nicaragua", "Niger", "Nigeria", "North Korea", "North Macedonia", "Norway", "Oman",
    "Pakistan", "Palau", "Palestine State", "Panama", "Papua New Guinea", "Paraguay", "Peru", "Philippines", "Poland", "Portugal", "Qatar",
    "Romania", "Russia", "Rwanda", "Saint Kitts and Nevis", "Saint Lucia", "Saint Vincent and the Grenadines", "Samoa", "San Marino", "Sao Tome and Principe", "Saudi Arabia", "Senegal", "Serbia", "Seychelles", "Sierra Leone", "Singapore", "Slovakia", "Slovenia", "Solomon Islands", "Somalia", "South Africa", "South Korea", "South Sudan", "Spain", "Sri Lanka", "Sudan", "Suriname", "Sweden", "Switzerland", "Syria",
    "Tajikistan", "Tanzania", "Thailand", "Timor-Leste", "Togo", "Tonga", "Trinidad and Tobago", "Tunisia", "Turkey", "Turkmenistan", "Tuvalu",
    "Uganda", "Ukraine", "United Arab Emirates", "United Kingdom", "United States", "Uruguay", "Uzbekistan", "Vanuatu", "Venezuela", "Vietnam",
    "Yemen", "Zambia", "Zimbabwe"
];

const Register = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const countryRef = useRef(null);
  const sponsorRequestRef = useRef(0);

  const [formData, setFormData] = useState({
    sponsorId: "",
    name: "",
    email: "",
    mobile: "",
    country: "",
    walletAddress: "",
    password: "",
    agreeTerms: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sponsorName, setSponsorName] = useState("");
  const [checkingSponsor, setCheckingSponsor] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalData, setModalData] = useState(null);
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);
  const [searchCountry, setSearchCountry] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phoneCountry, setPhoneCountry] = useState(null);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showModalPassword, setShowModalPassword] = useState(true);
  const [showModalTrxPassword, setShowModalTrxPassword] = useState(true);
  const [copiedCredential, setCopiedCredential] = useState("");

  const copyCredential = async (value, field) => {
    try {
      await navigator.clipboard.writeText(String(value ?? ""));
      setCopiedCredential(field);
      window.setTimeout(() => setCopiedCredential(""), 1800);
    } catch {
      setError("Unable to copy automatically. Please select and copy the detail.");
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const ref = params.get("ref");
    if (ref) setFormData((prev) => ({ ...prev, sponsorId: ref }));
  }, [location.search]);

  useEffect(() => {
    const sponsorId = formData.sponsorId.trim();
    const requestId = ++sponsorRequestRef.current;

    if (!sponsorId || sponsorId.length < 5) {
      setSponsorName("");
      setCheckingSponsor(false);
      return undefined;
    }

    setCheckingSponsor(true);
    const timeoutId = window.setTimeout(async () => {
      try {
        const res = await api.get(`/auth/check-sponsor/${encodeURIComponent(sponsorId)}`);
        if (requestId === sponsorRequestRef.current) {
          setSponsorName(res.data?.name || "Invalid Sponsor ID");
        }
      } catch {
        if (requestId === sponsorRequestRef.current) {
          setSponsorName("❌ Invalid Sponsor ID");
        }
      } finally {
        if (requestId === sponsorRequestRef.current) setCheckingSponsor(false);
      }
    }, 500);

    return () => window.clearTimeout(timeoutId);
  }, [formData.sponsorId]);

  useEffect(() => {
    const handleOutside = (event) => {
      if (countryRef.current && !countryRef.current.contains(event.target)) {
        setShowCountryDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const filteredCountries = useMemo(
    () => countryList.filter((country) => country.toLowerCase().includes(searchCountry.toLowerCase())),
    [searchCountry]
  );

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (error) setError("");
  };

  const handleCountrySelect = (countryName) => {
    const matchedDial = nexaDialCodes.find(
      (item) => item.name.toLowerCase() === countryName.toLowerCase()
    );
    // Never silently apply India's +91 to another country.
    setPhoneCountry(matchedDial || null);
    setFormData((prev) => ({ ...prev, country: countryName }));
    setShowCountryDropdown(false);
    setSearchCountry("");
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (checkingSponsor) {
      setError("Please wait while we verify the Sponsor ID.");
      return;
    }
    if (formData.sponsorId.trim().length < 5 || !sponsorName || sponsorName.includes("❌")) {
      setError("Please enter a valid Sponsor ID.");
      return;
    }
    if (!formData.country) {
      setError("Please select your country.");
      return;
    }
    if (!phoneCountry?.dial) {
      setError("The calling code for this country is not available yet. Please contact support.");
      return;
    }
    if (formData.password.length < 8 || formData.password.length > 30) {
      setError("Password must be between 8 and 30 characters.");
      return;
    }
    if (formData.password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await api.post("/auth/register", {
        ...formData,
        country: formData.country,
        mobileCountryCode: phoneCountry?.dial || "",
      });
      const formattedDate = new Date().toISOString().split("T")[0];

      setModalData({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        userId: res.data.userId,
        trxPassword: res.data.transactionPassword || "Check Email",
        date: formattedDate,
      });
      setShowModal(true);
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Check backend connection.");
    } finally {
      setLoading(false);
    }
  };

  const sponsorIsInvalid = sponsorName.includes("❌");
  const sponsorIsValid = Boolean(sponsorName) && !sponsorIsInvalid && !checkingSponsor;

  return (
    <div className="gw-register">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@400;500;600;700&display=swap');
        .gw-register{
          --black:#030403;--panel:#0b0c08;--panel2:#11120d;--gold:#d8ad4b;
          --gold-light:#ffe9a7;--gold-deep:#9c6e21;--text:#f5edda;--muted:#a79e89;
          --line:rgba(220,180,86,.23);
          min-height:100vh;padding:34px 20px;display:flex;align-items:center;justify-content:center;
          position:relative;overflow:hidden;background:var(--black);color:var(--text);
          font-family:'DM Sans',sans-serif;
        }
        .gw-register *{box-sizing:border-box}
        .gw-register:before{content:"";position:fixed;inset:0;pointer-events:none;
          background:radial-gradient(ellipse at 12% 15%,rgba(202,153,51,.14),transparent 32rem),
          radial-gradient(ellipse at 90% 85%,rgba(202,153,51,.11),transparent 29rem)}
        .gw-register:after{content:"";position:fixed;inset:18px;border:1px solid rgba(220,180,86,.09);pointer-events:none}
        .gw-reg-shell{position:relative;z-index:1;width:min(1080px,100%);display:grid;grid-template-columns:.88fr 1.12fr;
          min-height:690px;border:1px solid var(--line);background:rgba(8,9,6,.94);
          box-shadow:0 30px 100px rgba(0,0,0,.55)}
        .gw-reg-aside{position:relative;overflow:hidden;padding:42px 38px;display:flex;flex-direction:column;
          justify-content:space-between;background:linear-gradient(145deg,#f5dfa0 0%,#d8ad4b 52%,#96671e 100%);color:#171104}
        .gw-reg-aside:before{content:"";position:absolute;width:430px;height:430px;left:-170px;bottom:-175px;border:1px solid rgba(36,24,3,.23);border-radius:50%;
          box-shadow:0 0 0 25px rgba(36,24,3,.04),0 0 0 60px rgba(36,24,3,.035),0 0 0 100px rgba(36,24,3,.025)}
        .gw-reg-aside:after{content:"GW";position:absolute;right:-15px;bottom:70px;color:rgba(39,26,4,.09);
          font:700 175px/.8 'Space Grotesk';letter-spacing:-.13em}
        .gw-reg-brand{position:relative;z-index:1;display:inline-block;width:min(280px,100%);padding:12px;background:rgba(0,0,0,.9);border:1px solid rgba(255,255,255,.18)}
        .gw-reg-brand img{display:block;width:100%;height:auto}
        .gw-reg-aside-copy{position:relative;z-index:1;margin:65px 0 40px}
        .gw-reg-eyebrow{font-size:9px;font-weight:900;letter-spacing:.22em;text-transform:uppercase}
        .gw-reg-aside h1{margin:18px 0 16px;font:700 clamp(43px,5vw,64px)/.98 'Space Grotesk';letter-spacing:-.075em}
        .gw-reg-aside-copy p{max-width:340px;margin:0;color:#4b3710;font-size:12px;line-height:1.9}
        .gw-reg-benefits{position:relative;z-index:1;display:grid;gap:13px}
        .gw-reg-benefit{display:flex;align-items:center;gap:11px;color:#302208;font-size:10px;font-weight:800;letter-spacing:.04em}
        .gw-reg-benefit svg{flex:none}
        .gw-reg-aside-foot{position:relative;z-index:1;margin-top:34px;color:rgba(35,24,4,.65);font-size:9px;line-height:1.7}
        .gw-reg-main{padding:42px clamp(24px,5vw,58px);display:flex;flex-direction:column;justify-content:center}
        .gw-reg-topline{display:flex;justify-content:space-between;align-items:center;gap:15px;margin-bottom:29px}
        .gw-reg-back{display:inline-flex;align-items:center;gap:8px;color:var(--muted);font-size:10px;font-weight:700}
        .gw-reg-back:hover{color:var(--gold-light)}
        .gw-reg-step{color:#8d836d;font-size:9px;font-weight:800;letter-spacing:.15em;text-transform:uppercase}
        .gw-reg-heading{margin-bottom:26px}
        .gw-reg-kicker{display:flex;align-items:center;gap:9px;color:var(--gold);font-size:9px;font-weight:900;letter-spacing:.2em;text-transform:uppercase}
        .gw-reg-kicker:before{content:"";width:22px;height:1px;background:var(--gold)}
        .gw-reg-heading h2{margin:12px 0 8px;color:var(--gold-light);font:700 clamp(31px,4vw,43px)/1.02 'Space Grotesk';letter-spacing:-.06em}
        .gw-reg-heading p{margin:0;color:var(--muted);font-size:11px;line-height:1.7}
        .gw-reg-error{display:flex;align-items:flex-start;gap:9px;padding:12px 14px;margin:0 0 18px;border:1px solid rgba(255,103,103,.3);background:rgba(160,34,34,.12);color:#ffbaba;font-size:11px;line-height:1.6}
        .gw-reg-form{display:grid;grid-template-columns:1fr 1fr;gap:14px 13px}
        .gw-reg-field{min-width:0;position:relative}
        .gw-reg-field.full{grid-column:1/-1}
        .gw-reg-field label{display:block;margin:0 0 7px;color:#c9bea4;font-size:9px;font-weight:800;letter-spacing:.11em;text-transform:uppercase}
        .gw-reg-input-wrap{position:relative}
        .gw-reg-field-icon{position:absolute;left:13px;top:50%;transform:translateY(-50%);color:#b18a3c;pointer-events:none}
        .gw-reg-input,.gw-reg-select-trigger{width:100%;height:47px;padding:0 13px 0 40px;border:1px solid rgba(219,179,85,.2);border-radius:3px;outline:none;background:#10110c;color:#f5edda;font:500 11px 'DM Sans';transition:border-color .2s,box-shadow .2s}
        .gw-reg-input::placeholder{color:#716b5d}
        .gw-reg-input:focus,.gw-reg-select-trigger:focus{border-color:#d8ad4b;box-shadow:0 0 0 3px rgba(216,173,75,.08)}
        .gw-reg-input:disabled{opacity:.65}
        .gw-reg-input.password{padding-right:43px}
        .gw-reg-eye{position:absolute;right:10px;top:50%;transform:translateY(-50%);border:0;background:none;color:#9c906f;cursor:pointer;padding:5px}
        .gw-reg-sponsor-status{display:flex;align-items:center;gap:6px;margin:7px 0 0 2px;font-size:9px;font-weight:700}
        .gw-reg-sponsor-status.valid{color:#d9bd73}.gw-reg-sponsor-status.invalid{color:#ff8888}.gw-reg-sponsor-status.pending{color:#b9a77d}
        .gw-reg-select-trigger{display:flex;align-items:center;justify-content:space-between;text-align:left;cursor:pointer}
        .gw-reg-field .gw-reg-select-trigger{padding-left:40px}
        .gw-reg-field .gw-reg-select-trigger span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .gw-reg-country-menu{border-radius:14px;max-height:260px;overflow:hidden}
        .gw-reg-country-list{max-height:190px;overflow-y:auto;overscroll-behavior:contain}

        .gw-reg-select-trigger.placeholder{color:#716b5d}
        .gw-reg-country-menu{position:absolute;z-index:20;top:calc(100% + 6px);left:0;right:0;padding:8px;border:1px solid var(--line);background:#11120d;box-shadow:0 18px 38px rgba(0,0,0,.55)}
        .gw-reg-country-search{width:100%;height:39px;padding:0 11px;border:1px solid rgba(219,179,85,.2);outline:none;background:#080906;color:#fff;font:11px 'DM Sans'}
        .gw-reg-country-list{max-height:190px;overflow:auto;margin-top:6px}
        .gw-reg-country-option{width:100%;padding:10px;text-align:left;border:0;border-bottom:1px solid rgba(255,255,255,.04);background:transparent;color:#e9dfc8;font:11px 'DM Sans';cursor:pointer}
        .gw-reg-country-option:hover,.gw-reg-country-option[aria-selected="true"]{background:rgba(216,173,75,.13);color:var(--gold-light)}
        .gw-reg-country-empty{padding:13px;color:var(--muted);font-size:10px}

        .nexa-reg-phone-row{display:grid;grid-template-columns:88px minmax(0,1fr);gap:10px}
        .nexa-reg-dial-prefix{
          min-width:0;height:53px;display:flex;align-items:center;justify-content:center;
          border:1px solid rgba(191,180,220,.16);border-radius:15px;background:#17152b;
          color:#cbbaff;font:700 14px 'DM Sans';letter-spacing:.02em;
        }
        .nexa-reg-dial-prefix.is-empty{background:#0c0d19;color:transparent;}
        .nexa-reg-mobile{min-width:0;padding-left:16px}
        @media(max-width:480px){
          .nexa-reg-phone-row{grid-template-columns:76px minmax(0,1fr);gap:8px}
          .nexa-reg-dial-prefix{height:51px;font-size:13px}
          .nexa-reg-mobile{padding-left:13px}
        }
        .gw-reg-submit{grid-column:1/-1;width:100%;height:49px;display:flex;align-items:center;justify-content:center;gap:10px;margin-top:3px;border:0;border-radius:3px;background:linear-gradient(110deg,#f8e6aa,#d8ad4b 55%,#a97625);color:#171104;font:900 10px 'DM Sans';letter-spacing:.16em;text-transform:uppercase;cursor:pointer;box-shadow:0 9px 28px rgba(216,173,75,.13);transition:filter .2s,transform .2s}
        .gw-reg-submit:hover:not(:disabled){filter:brightness(1.08);transform:translateY(-2px)}
        .gw-reg-submit:disabled{opacity:.6;cursor:not-allowed}
        .gw-reg-login{margin:22px 0 0;text-align:center;color:#8e8778;font-size:10px}
        .gw-reg-login a{color:var(--gold-light);font-weight:800}
        .gw-reg-security{display:flex;justify-content:center;align-items:center;gap:7px;margin-top:17px;color:#6e685a;font-size:9px}
        .gw-reg-modal-backdrop{position:fixed;z-index:1000;inset:0;display:grid;place-items:center;padding:18px;background:rgba(0,0,0,.82);backdrop-filter:blur(8px)}
        .gw-reg-modal{position:relative;width:min(440px,100%);max-height:90vh;overflow:auto;padding:34px 28px 27px;border:1px solid rgba(225,185,93,.4);background:linear-gradient(160deg,#14150f,#080906 62%);box-shadow:0 30px 100px rgba(0,0,0,.7)}
        .gw-reg-modal-close{position:absolute;top:13px;right:13px;width:33px;height:33px;display:grid;place-items:center;border:1px solid var(--line);background:transparent;color:#c6b78f;cursor:pointer}
        .gw-reg-success-icon{width:57px;height:57px;display:grid;place-items:center;margin:0 auto 17px;border:1px solid rgba(223,185,94,.6);border-radius:50%;background:rgba(216,173,75,.12);color:var(--gold-light)}
        .gw-reg-modal h3{margin:0;text-align:center;color:var(--gold-light);font:700 25px 'Space Grotesk';letter-spacing:-.04em}
        .gw-reg-modal-sub{margin:8px 0 22px;text-align:center;color:var(--muted);font-size:11px;line-height:1.6}
        .gw-reg-details{padding:7px 15px;border:1px solid var(--line);background:rgba(255,255,255,.025)}
        .gw-reg-detail-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid rgba(255,255,255,.07);font-size:10px}
        .gw-reg-detail-row:last-child{border-bottom:0}
        .gw-reg-detail-row span:first-child{color:#958c79}
        .gw-reg-detail-row strong{max-width:65%;overflow-wrap:anywhere;text-align:right;color:#f4e8c9;font-size:10px}
        .gw-reg-secret{display:flex;align-items:center;justify-content:flex-end;gap:7px}
        .gw-reg-secret button{padding:2px;border:0;background:transparent;color:var(--gold);cursor:pointer}
        .gw-reg-modal-login{width:100%;height:47px;margin-top:19px;border:0;background:linear-gradient(110deg,#f8e6aa,#d8ad4b 55%,#a97625);color:#171104;font:900 10px 'DM Sans';letter-spacing:.12em;text-transform:uppercase;cursor:pointer}
        .gw-reg-modal-note{margin:13px 0 0;color:#77705f;text-align:center;font-size:9px;line-height:1.65}
        @media(max-width:850px){
          .gw-reg-shell{grid-template-columns:.72fr 1.28fr}
          .gw-reg-aside{padding:32px 25px}
          .gw-reg-main{padding:35px 28px}
          .gw-reg-aside h1{font-size:46px}
        }
        @media(max-width:650px){
          .gw-register{padding:15px 12px;align-items:flex-start}
          .gw-register:after{inset:6px}
          .gw-reg-shell{width:100%;grid-template-columns:1fr;min-height:0;margin:12px 0;border:1px solid var(--line)}
          .gw-reg-aside{min-height:0;padding:19px 20px 20px}
          .gw-reg-brand{width:180px;padding:8px}
          .gw-reg-aside-copy{margin:23px 0 14px}
          .gw-reg-aside h1{margin:9px 0 7px;font-size:34px}
          .gw-reg-aside-copy p{font-size:10px;max-width:100%}
          .gw-reg-benefits{grid-template-columns:1fr 1fr;gap:9px}
          .gw-reg-benefit{font-size:8px}
          .gw-reg-aside-foot{display:none}
          .gw-reg-aside:after{font-size:100px;bottom:18px}
          .gw-reg-main{padding:26px 20px 27px}
          .gw-reg-topline{margin-bottom:22px}
          .gw-reg-heading{margin-bottom:20px}
          .gw-reg-heading h2{font-size:34px}
        }
        @media(max-width:390px){
          .gw-reg-form{grid-template-columns:1fr;gap:13px}
          .gw-reg-field.full,.gw-reg-terms,.gw-reg-submit{grid-column:auto}
          .gw-reg-aside h1{font-size:30px}
          .gw-reg-main{padding:23px 16px}
          .gw-reg-detail-row{font-size:9px}
        }
        @media(prefers-reduced-motion:reduce){
          .gw-register *,.gw-register *:before,.gw-register *:after{transition-duration:.01ms!important;animation-duration:.01ms!important}
        }

        /* NEXA GLOBAL registration — matching the supplied violet cosmic login reference */
        .gw-register{
          --black:#080617;--panel:#111222;--panel2:#17162d;--gold:#9b79ff;
          --gold-light:#f2edff;--gold-deep:#6545dc;--text:#f5f1ff;--muted:#b7aecf;
          --line:rgba(170,145,255,.25);
          min-height:100vh;padding:22px clamp(12px,2.4vw,34px);
          background:
            radial-gradient(ellipse at 10% 12%,rgba(91,40,190,.48),transparent 38%),
            radial-gradient(ellipse at 91% 84%,rgba(18,155,183,.25),transparent 37%),
            radial-gradient(ellipse at 90% 4%,rgba(165,54,145,.23),transparent 32%),
            linear-gradient(135deg,#1b1040 0%,#0b081c 57%,#070615 100%);
          color:var(--text);
        }
        .gw-register:before{
          background:
            radial-gradient(circle at 15% 20%,rgba(255,255,255,.55) 1px,transparent 2px),
            radial-gradient(circle at 35% 75%,rgba(255,255,255,.35) 1px,transparent 2px),
            radial-gradient(circle at 75% 18%,rgba(255,255,255,.4) 1px,transparent 2px),
            radial-gradient(circle at 90% 58%,rgba(255,255,255,.35) 1px,transparent 2px);
          background-size:170px 170px,230px 230px,190px 190px,250px 250px;
        }
        .gw-register:after{inset:8px;border:1px solid rgba(174,148,255,.1)}
        .gw-reg-shell{
          width:min(1450px,100%);min-height:calc(100svh - 44px);
          grid-template-columns:minmax(0,1.05fr) minmax(500px,.95fr);
          border:1px solid rgba(174,148,255,.24);border-radius:25px;overflow:hidden;
          background:rgba(11,9,27,.84);
          box-shadow:0 30px 100px rgba(0,0,0,.48),inset 0 1px rgba(255,255,255,.035);
        }
        .gw-reg-aside{
          min-width:0;padding:clamp(28px,4vw,58px);
          background:
            radial-gradient(ellipse at 30% 20%,rgba(92,45,190,.62),transparent 52%),
            radial-gradient(ellipse at 88% 90%,rgba(16,149,179,.24),transparent 42%),
            linear-gradient(145deg,#26134f 0%,#100a2b 60%,#080718 100%);
          color:#f7f3ff;
        }
        .gw-reg-aside:before{
          width:min(760px,95%);height:auto;aspect-ratio:1;left:-25%;bottom:-24%;
          border:8px solid rgba(74,220,241,.16);border-left-color:rgba(74,220,241,.58);
          border-bottom-color:rgba(155,117,255,.5);transform:rotate(23deg);
          box-shadow:0 0 0 18px rgba(110,82,226,.07),0 0 0 52px rgba(110,82,226,.045),0 0 0 95px rgba(110,82,226,.025);
        }
        .gw-reg-aside:after{
          content:"N";right:-10px;bottom:50px;color:rgba(190,165,255,.055);
          font:700 clamp(150px,20vw,260px)/.8 'Space Grotesk';letter-spacing:-.13em;
        }
        .gw-reg-brand{
          position:relative;z-index:2;display:flex;align-items:center;gap:12px;
          width:max-content;max-width:100%;padding:0;border:0;background:transparent;
          color:#f7f3ff;text-decoration:none;
        }
        .nexa-reg-mark{
          width:49px;height:49px;display:grid;place-items:center;border-radius:15px;
          border:1px solid rgba(184,158,255,.72);background:linear-gradient(145deg,#39216f,#11112d);
          color:#61def5;font:800 28px 'Space Grotesk';box-shadow:0 0 28px rgba(116,75,255,.25);
        }
        .nexa-reg-mark span{color:#f16acb}
        .nexa-reg-word{font:700 23px 'Space Grotesk';letter-spacing:-.045em;white-space:nowrap}
        .nexa-reg-word b{color:#a991ff}
        .gw-reg-aside-copy{max-width:590px;margin:clamp(65px,12vh,150px) 0 45px}
        .gw-reg-eyebrow{color:#a990ff;font-size:10px;letter-spacing:.2em}
        .gw-reg-aside h1{
          color:#f7f3ff;font-size:clamp(45px,5.3vw,76px);line-height:1.02;
          letter-spacing:-.07em;
        }
        .gw-reg-aside h1 span{
          background:linear-gradient(90deg,#c6a8ff,#7f91ff);background-clip:text;
          -webkit-background-clip:text;color:transparent;
        }
        .gw-reg-aside-copy p{max-width:420px;color:#c3badb;font-size:14px;line-height:1.8}
        .gw-reg-benefits{gap:14px}
        .gw-reg-benefit{color:#eee9ff;font-size:12px;letter-spacing:0}
        .gw-reg-benefit svg{color:#5de1f4;width:19px;height:19px}
        .gw-reg-benefit:nth-child(2) svg{color:#a990ff}
        .gw-reg-benefit:nth-child(3) svg{color:#f16acb}
        .gw-reg-benefit:nth-child(4) svg{color:#62d9e9}
        .gw-reg-aside-foot{color:#9389ad}
        .gw-reg-main{
          min-width:0;padding:clamp(28px,4vw,56px);
          background:radial-gradient(ellipse at 90% 95%,rgba(19,150,179,.12),transparent 42%);
        }
        .gw-reg-back{color:#aaa1c4;font-size:11px}
        .gw-reg-back:hover{color:#cbbaff}
        .gw-reg-step{color:#9d91c0}
        .gw-reg-kicker{color:#65dff6;font-size:10px}
        .gw-reg-kicker:before{background:#65dff6}
        .gw-reg-heading h2{color:#f5f1ff;font-size:clamp(34px,3.5vw,48px)}
        .gw-reg-heading p{color:#c1b8d6;font-size:13px}
        .gw-reg-form{gap:16px 14px}
        .gw-reg-field label{color:#d5cde6;font-size:11px;letter-spacing:.02em;text-transform:none}
        .gw-reg-field-icon{color:#9e86f4}
        .gw-reg-input,.gw-reg-select-trigger{
          height:53px;border:1px solid rgba(191,180,220,.16);border-radius:15px;
          background:#0c0d19;color:#f7f3ff;font-size:13px;
        }
        .gw-reg-input::placeholder{color:#898ba5}
        .gw-reg-input:focus,.gw-reg-select-trigger:focus{
          border-color:rgba(153,120,255,.82);box-shadow:0 0 0 4px rgba(132,94,255,.12);background:#101020;
        }
        .gw-reg-eye{color:#a9a0c2}
        .gw-reg-sponsor-status.valid{color:#34d399}
        .gw-reg-sponsor-status.invalid{color:#ff9292}
        .gw-reg-country-menu{border:1px solid var(--line);border-radius:14px;background:#111126}
        .gw-reg-country-search{border:1px solid rgba(170,145,255,.25);border-radius:10px;background:#080817;color:#fff}
        .gw-reg-country-option{color:#e9e2fa}
        .gw-reg-country-option:hover,.gw-reg-country-option[aria-selected="true"]{background:rgba(132,94,255,.16);color:#d9caff}
        .gw-reg-terms{color:#bdb4d2;font-size:11px}
        .gw-reg-terms input{accent-color:#8060f4}
        .gw-reg-terms a{color:#b79eff}
        .gw-reg-submit{
          min-height:56px;border:1px solid rgba(198,181,255,.42);border-radius:16px;
          background:linear-gradient(110deg,#8962ff,#5b3de3);color:#fff;
          font:700 13px 'DM Sans';letter-spacing:0;text-transform:none;
          box-shadow:0 12px 32px rgba(99,65,224,.28),inset 0 1px rgba(255,255,255,.2);
        }
        .gw-reg-submit:hover:not(:disabled){filter:brightness(1.1);transform:translateY(-1px)}
        .gw-reg-login{color:#aaa2bd;font-size:12px}
        .gw-reg-login a{color:#b59aff}
        .gw-reg-security{color:#9189a8;font-size:10px}
        .gw-reg-security svg{color:#5de1f4}
        .gw-reg-modal{
          border:1px solid rgba(170,145,255,.35);border-radius:22px;
          background:linear-gradient(160deg,#19152f,#090817 75%);
        }
        .gw-reg-modal h3{color:#f4efff}
        .gw-reg-success-icon{border-color:rgba(93,225,244,.45);background:rgba(93,225,244,.08);color:#5de1f4}
        .gw-reg-detail-row strong{color:#f4efff}
        .gw-reg-modal-login{
          border-radius:13px;background:linear-gradient(110deg,#8962ff,#5b3de3);
          color:#fff;font:700 12px 'DM Sans';letter-spacing:0;text-transform:none;
        }
        @media(max-width:1000px){
          .gw-reg-shell{grid-template-columns:minmax(0,.88fr) minmax(440px,1.12fr)}
          .gw-reg-aside{padding:34px 28px}
          .gw-reg-main{padding:34px 30px}
          .gw-reg-aside-copy{margin-top:85px}
          .gw-reg-aside h1{font-size:clamp(40px,5vw,58px)}
        }
        @media(max-width:760px){
          .gw-register{padding:12px;align-items:flex-start}
          .gw-reg-shell{width:100%;min-height:0;grid-template-columns:1fr;border-radius:21px}
          .gw-reg-aside{min-height:0;padding:22px 22px 20px}
          .gw-reg-aside-copy{margin:25px 0 18px}
          .gw-reg-aside h1{font-size:clamp(34px,8vw,48px);margin:10px 0}
          .gw-reg-aside-copy p{font-size:12px;max-width:520px}
          .gw-reg-benefits{grid-template-columns:1fr 1fr;gap:10px}
          .gw-reg-benefit{font-size:10px}
          .gw-reg-aside-foot{display:none}
          .gw-reg-main{padding:26px 22px 30px}
          .gw-reg-topline{margin-bottom:20px}
        }
        @media(max-width:480px){
          .gw-register{padding:8px}
          .gw-reg-shell{border-radius:17px}
          .gw-reg-aside{padding:18px 17px}
          .nexa-reg-mark{width:43px;height:43px;font-size:25px}
          .nexa-reg-word{font-size:20px}
          .gw-reg-aside-copy{margin:20px 0 14px}
          .gw-reg-aside h1{font-size:35px}
          .gw-reg-benefits{grid-template-columns:1fr 1fr}
          .gw-reg-benefit{font-size:9px;gap:7px}
          .gw-reg-main{padding:22px 16px 25px}
          .gw-reg-heading h2{font-size:32px}
          .gw-reg-form{grid-template-columns:1fr;gap:13px}
          .gw-reg-field.full,.gw-reg-submit{grid-column:1}
          .gw-reg-input,.gw-reg-select-trigger{height:51px}
          .gw-reg-topline{gap:8px}
          .gw-reg-step{font-size:8px}
        }
        @media(prefers-reduced-motion:reduce){
          .gw-register *,.gw-register *:before,.gw-register *:after{transition-duration:.01ms!important;animation-duration:.01ms!important}
        }

      `}</style>

      <div className="gw-reg-shell">
        <aside className="gw-reg-aside">
          <div className="nexa-reg-cosmic" aria-hidden="true">
            <div className="nexa-reg-orbit"></div>
            <div className="nexa-reg-planet"></div>
            <span className="nexa-reg-moon nexa-reg-moon-one"></span>
            <span className="nexa-reg-moon nexa-reg-moon-two"></span>
          </div>
          <div>
            <Link to="/" className="gw-reg-brand nexa-reg-brand" aria-label="Nexa Global home">
              <span className="nexa-reg-mark">N<span>.</span></span>
              <span className="nexa-reg-word">NEXA <b>GLOBAL</b></span>
            </Link>
            <div className="gw-reg-aside-copy">
              <div className="gw-reg-eyebrow">THE NEXA GLOBAL EXPERIENCE</div>
              <h1>YOUR<br/>JOURNEY.<br/><span>YOUR WORLD.</span></h1>
              <p>Create your Nexa Global membership and access your connected account experience.</p>
            </div>
          </div>
          <div>
            <div className="gw-reg-benefits">
              <div className="gw-reg-benefit"><BadgeCheck size={15}/> Guided account setup</div>
              <div className="gw-reg-benefit"><Globe2 size={15}/> Global member access</div>
              <div className="gw-reg-benefit"><ShieldCheck size={15}/> Account awareness</div>
              <div className="gw-reg-benefit"><Sparkles size={15}/> A fresh experience</div>
            </div>
            <div className="gw-reg-aside-foot">Nexa Global · Connect · Explore · Manage</div>
          </div>
        </aside>

        <section className="gw-reg-main">
          <div className="gw-reg-topline">
            <Link to="/" className="gw-reg-back"><ArrowLeft size={14}/> Back to home</Link>
            <span className="gw-reg-step">MEMBER REGISTRATION · 01</span>
          </div>

          <div className="gw-reg-heading">
            <div className="gw-reg-kicker">CREATE YOUR ACCOUNT</div>
            <h2>Create your account</h2>
            <p>It takes a minute. You need a referral code from a member.</p>
          </div>

          {error && (
            <div className="gw-reg-error" role="alert">
              <CircleAlert size={16} style={{flex:"none",marginTop:1}}/>
              <span>{error}</span>
            </div>
          )}

          <form className="gw-reg-form" onSubmit={handleSubmit}>
            {/* <div className="gw-reg-field full">
              <label htmlFor="gw-sponsor">Referral code</label>
              <div className="gw-reg-input-wrap">
                <UserRound className="gw-reg-field-icon" size={16}/>
                <input id="gw-sponsor" className="gw-reg-input" type="text" name="sponsorId" value={formData.sponsorId} onChange={handleChange} placeholder="Enter sponsor ID" autoComplete="off" required/>
              </div>
              {checkingSponsor && <div className="gw-reg-sponsor-status pending"><LoaderCircle size={12} className="gw-spin"/> Checking sponsor details…</div>}
              {!checkingSponsor && sponsorIsValid && <div className="gw-reg-sponsor-status valid"><BadgeCheck size={12}/> Sponsor verified: {sponsorName}</div>}
              {!checkingSponsor && sponsorIsInvalid && <div className="gw-reg-sponsor-status invalid"><CircleAlert size={12}/> Invalid Sponsor ID</div>}
            </div> */}

            <div className="gw-reg-field full">
  <label htmlFor="gw-sponsor">Referral code</label>

  <div
    className="gw-reg-input-wrap"
    style={{
      borderColor: sponsorIsValid && !checkingSponsor ? '#16a34a' : undefined,
      boxShadow: sponsorIsValid && !checkingSponsor
        ? '0 0 0 2px rgba(22, 163, 74, 0.12)'
        : undefined
    }}
  >
    <UserRound
      className="gw-reg-field-icon"
      size={16}
      style={{
        color: sponsorIsValid && !checkingSponsor ? '#16a34a' : undefined
      }}
    />

    <input
      id="gw-sponsor"
      className="gw-reg-input"
      type="text"
      name="sponsorId"
      value={formData.sponsorId}
      onChange={handleChange}
      placeholder="Enter sponsor ID"
      autoComplete="off"
      required
    />
  </div>

 {checkingSponsor && (
  <div
    className="gw-reg-sponsor-status pending"
    style={{ color: '#16a34a' }}
  >
    <LoaderCircle size={12} className="gw-spin" style={{ color: '#16a34a' }} />
    Checking sponsor details…
  </div>
)}

{!checkingSponsor && sponsorIsValid && (
  <div
    className="gw-reg-sponsor-status valid"
    style={{ color: '#16a34a' }}
  >
    <BadgeCheck size={12} style={{ color: '#16a34a' }} />
    Sponsor verified: {sponsorName}
  </div>
)}

{!checkingSponsor && sponsorIsInvalid && (
  <div className="gw-reg-sponsor-status invalid">
    <CircleAlert size={12} />
    Invalid Sponsor ID
  </div>
)}
</div>

            <div className="gw-reg-field full">
              <label htmlFor="gw-name">Full name</label>
              <div className="gw-reg-input-wrap">
                <UserRound className="gw-reg-field-icon" size={16}/>
                <input id="gw-name" className="gw-reg-input" type="text" name="name" value={formData.name} onChange={handleChange} placeholder="Your name" autoComplete="name" required/>
              </div>
            </div>

            <div className="gw-reg-field full">
              <label htmlFor="gw-email">Email</label>
              <div className="gw-reg-input-wrap">
                <Mail className="gw-reg-field-icon" size={16}/>
                <input id="gw-email" className="gw-reg-input" type="email" name="email" value={formData.email} onChange={handleChange} placeholder="you@example.com" autoComplete="email" required/>
              </div>
            </div>

            <div className="gw-reg-field full" ref={countryRef}>
              <label htmlFor="gw-country-search">Country</label>
              <div className="gw-reg-input-wrap">
                <Globe2 className="gw-reg-field-icon" size={16} />
                <button
                  type="button"
                  className={`gw-reg-select-trigger ${!formData.country ? "placeholder" : ""}`}
                  aria-expanded={showCountryDropdown}
                  aria-controls="gw-country-options"
                  onClick={() => setShowCountryDropdown((open) => !open)}
                >
                  <span>{formData.country || "Select your country"}</span>
                  <ChevronDown size={16} />
                </button>
              </div>

              {showCountryDropdown && (
                <div className="gw-reg-country-menu">
                  <input
                    id="gw-country-search"
                    className="gw-reg-country-search"
                    type="search"
                    value={searchCountry}
                    onChange={(event) => setSearchCountry(event.target.value)}
                    placeholder="Search country..."
                    autoComplete="off"
                    autoFocus
                  />
                  <div className="gw-reg-country-list" id="gw-country-options" role="listbox">
                    {filteredCountries.length > 0 ? (
                      filteredCountries.map((country) => (
                        <button
                          key={country}
                          type="button"
                          role="option"
                          aria-selected={formData.country === country}
                          className="gw-reg-country-option"
                          onClick={() => handleCountrySelect(country)}
                        >
                          {country}
                        </button>
                      ))
                    ) : (
                      <div className="gw-reg-country-empty">No countries found</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="gw-reg-field full">
              <label htmlFor="gw-mobile">Phone</label>
              <div className="nexa-reg-phone-row">
                <div
                  className={`nexa-reg-dial-prefix ${!phoneCountry?.dial ? "is-empty" : ""}`}
                  aria-label={phoneCountry?.dial ? `Country calling code ${phoneCountry.dial}` : "Select a country to show its calling code"}
                >
                  {phoneCountry?.dial || ""}
                </div>
                <input
                  id="gw-mobile"
                  className="gw-reg-input nexa-reg-mobile"
                  type="tel"
                  name="mobile"
                  value={formData.mobile}
                  onChange={handleChange}
                  placeholder="Phone number"
                  autoComplete="tel-national"
                  required
                />
              </div>
            </div>

            <div className="gw-reg-field full">
              <label htmlFor="gw-wallet">USDT BEP-20 Wallet Address *</label>
              <div className="gw-reg-input-wrap">
                <Wallet className="gw-reg-field-icon" size={16}/>
                <input
                  id="gw-wallet"
                  className="gw-reg-input"
                  type="text"
                  name="walletAddress"
                  value={formData.walletAddress}
                  onChange={handleChange}
                  placeholder="Enter your BEP-20 wallet address"
                  autoComplete="off"
                  spellCheck={false}
                  required
                />
              </div>
            </div>

            <div className="gw-reg-field full">
              <label htmlFor="gw-password">Create login password *</label>
              <div className="gw-reg-input-wrap">
                <KeyRound className="gw-reg-field-icon" size={16}/>
                <input id="gw-password" className="gw-reg-input password" type={showPassword ? "text" : "password"} name="password" value={formData.password} onChange={handleChange} placeholder="Create a secure password" autoComplete="new-password" required/>
                <button className="gw-reg-eye" type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((v) => !v)}>{showPassword ? <EyeOff size={16}/> : <Eye size={16}/>}</button>
              </div>
            </div>

            <div className="gw-reg-field full">
              <label htmlFor="gw-confirm-password">Confirm password *</label>
              <div className="gw-reg-input-wrap">
                <KeyRound className="gw-reg-field-icon" size={16}/>
                <input
                  id="gw-confirm-password"
                  className="gw-reg-input password"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    if (error) setError("");
                  }}
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  required
                />
                <button
                  className="gw-reg-eye"
                  type="button"
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  onClick={() => setShowConfirmPassword((value) => !value)}
                >
                  {showConfirmPassword ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </div>
            </div>

            <button className="gw-reg-submit" type="submit" disabled={loading || checkingSponsor || sponsorIsInvalid}>
              {loading ? <><LoaderCircle size={16} className="gw-spin"/> Creating account…</> : <>Create account <ArrowRight size={16}/></>}
            </button>
          </form>

          <p className="gw-reg-login">Already a member? <Link to="/login">Sign in to your account</Link></p>
          <div className="gw-reg-security"><ShieldCheck size={13}/> Keep your login details private and secure</div>
        </section>
      </div>

      {showModal && modalData && (
        <div className="gw-reg-modal-backdrop" role="presentation">
          <div className="gw-reg-modal nexa-success-modal" role="dialog" aria-modal="true" aria-labelledby="gw-success-title">
            <div className="nexa-success-heading">
              <h3 id="gw-success-title">You're in</h3>
              <p>Save your User ID — you sign in with it.</p>
            </div>

            <div className="nexa-success-details">
              <div className="nexa-success-icon"><BadgeCheck size={30}/></div>

              <div className="nexa-credential">
                <label>User ID</label>
                <div className="nexa-credential-value">
                  <strong>{modalData.userId}</strong>
                  <button type="button" onClick={() => copyCredential(modalData.userId, "userId")} aria-label="Copy User ID">
                    {copiedCredential === "userId" ? <Check size={18}/> : <Copy size={18}/>}
                    <span>{copiedCredential === "userId" ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </div>

              <div className="nexa-credential">
                <label>Password</label>
                <div className="nexa-credential-value">
                  <strong>{showModalPassword ? modalData.password : "••••••••"}</strong>
                  <button type="button" onClick={() => copyCredential(modalData.password, "password")} aria-label="Copy password">
                    {copiedCredential === "password" ? <Check size={18}/> : <Copy size={18}/>}
                    <span>{copiedCredential === "password" ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </div>

              <div className="nexa-credential">
                <label>Transaction Password</label>
                <div className="nexa-credential-value">
                  <strong>
                    {showModalTrxPassword
                      ? modalData.trxPassword
                      : "••••••••"}
                  </strong>
                  <button
                    type="button"
                    onClick={() => copyCredential(modalData.trxPassword, "trxPassword")}
                    aria-label="Copy transaction password"
                  >
                    {copiedCredential === "trxPassword" ? <Check size={18}/> : <Copy size={18}/>}
                    <span>{copiedCredential === "trxPassword" ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </div>

              <p className="nexa-success-note">We also emailed these details to you. Never share your password with anyone.</p>
            </div>

            <button className="gw-reg-modal-login nexa-success-continue" type="button" onClick={() => navigate("/login")}>
              Continue to login <ArrowRight size={18}/>
            </button>
          </div>
        </div>
      )}
      <style>{`
        @keyframes gwSpin{to{transform:rotate(360deg)}}
        .gw-register .gw-spin{animation:gwSpin 1s linear infinite}

        /* Registration success popup — violet credential card */
        .gw-reg-modal-backdrop{
          z-index:1100;padding:18px;background:rgba(3,3,15,.78);
          backdrop-filter:blur(10px);
        }
        .gw-reg-modal.nexa-success-modal{
          width:min(455px,100%);max-height:90vh;overflow:auto;padding:34px 29px 28px;
          border:1px solid rgba(168,145,255,.24);border-radius:25px;
          background:linear-gradient(155deg,#17172a 0%,#10111f 58%,#0c0e1c 100%);
          box-shadow:0 28px 90px rgba(0,0,0,.62),0 0 55px rgba(102,73,218,.13);
          color:#f5f1ff;
        }
        .nexa-success-heading h3{
          margin:0;color:#f7f4ff;text-align:left;font:700 34px/1.15 'Space Grotesk';
          letter-spacing:-.055em;
        }
        .nexa-success-heading p{
          margin:12px 0 25px;color:#b9b5ce;font-size:15px;line-height:1.55;text-align:left;
        }
        .nexa-success-details{
          padding:24px 22px 20px;border:1px solid rgba(180,169,220,.13);
          border-radius:23px;background:linear-gradient(145deg,rgba(255,255,255,.045),rgba(255,255,255,.012));
          box-shadow:inset 0 1px rgba(255,255,255,.025);
        }
        .nexa-success-icon{
          width:62px;height:62px;display:grid;place-items:center;margin:0 0 24px;
          border:1px solid rgba(153,126,255,.16);border-radius:50%;
          background:rgba(127,100,222,.12);color:#ad91ff;
        }
        .nexa-credential{margin-top:20px}
        .nexa-credential label{
          display:block;margin:0 0 9px;color:#c5c0d7;font-size:14px;font-weight:600;
        }
        .nexa-credential-value{
          min-height:62px;display:flex;align-items:center;justify-content:space-between;gap:10px;
          padding:7px 8px 7px 16px;border:1px solid rgba(179,169,220,.13);
          border-radius:17px;background:#0b0c19;box-shadow:inset 0 2px 8px rgba(0,0,0,.2);
        }
        .nexa-credential-value strong{
          min-width:0;overflow-wrap:anywhere;color:#f5f1ff;font-size:15px;font-weight:600;
          text-align:left;
        }
        .nexa-credential-value button{
          flex:none;min-width:103px;height:46px;display:flex;align-items:center;justify-content:center;gap:9px;
          padding:0 12px;border:1px solid rgba(180,169,220,.12);border-radius:13px;
          background:#1a1b2b;color:#eeeaff;font:600 13px 'DM Sans';cursor:pointer;
          transition:background .2s,border-color .2s;
        }
        .nexa-credential-value button:hover{
          background:#25223c;border-color:rgba(169,144,255,.4);
        }
        .nexa-success-note{
          margin:20px 0 0;color:#a8a5bc;font-size:13px;line-height:1.7;text-align:left;
        }
        .gw-reg-modal-login.nexa-success-continue{
          min-height:63px;height:auto;display:flex;align-items:center;justify-content:center;gap:12px;
          margin-top:25px;border:1px solid rgba(200,184,255,.28);border-radius:17px;
          background:linear-gradient(110deg,#8962ff,#5b3de3);color:#fff;
          font:700 15px 'DM Sans';letter-spacing:0;text-transform:none;
          box-shadow:0 12px 30px rgba(99,65,224,.3),inset 0 1px rgba(255,255,255,.2);
        }
        .gw-reg-modal-login.nexa-success-continue:hover{filter:brightness(1.1)}
        @media(max-width:480px){
          .gw-reg-modal.nexa-success-modal{padding:29px 19px 21px;border-radius:22px}
          .nexa-success-heading h3{font-size:31px}
          .nexa-success-heading p{font-size:13px;margin:10px 0 21px}
          .nexa-success-details{padding:20px 16px 17px;border-radius:19px}
          .nexa-credential-value{min-height:58px;padding-left:12px}
          .nexa-credential-value strong{font-size:13px}
          .nexa-credential-value button{min-width:88px;height:42px;font-size:12px}
          .nexa-success-note{font-size:12px}
          .gw-reg-modal-login.nexa-success-continue{min-height:58px;font-size:14px}
        }
      `}</style>
    </div>
  );
};

export default Register;
