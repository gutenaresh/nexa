require('dotenv').config();

const express = require('express');
const router = express.Router();

const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const User = require('../models/User');
const Setting = require('../models/Setting');
const sanitizeUser = require('../utils/sanitizeUser');
const sendEmail = require('../utils/sendEmail');
const checkFeature = require('../middleware/checkFeatureEnabled');

const DummyUser = require('../models/DummyUser.js');
const LoginHistory = require('../models/LoginHistory');
const IpRule = require('../models/IpRule');
const BlockedDevice = require('../models/BlockedDevice');

const JWT_SECRET = process.env.JWT_SECRET;
const FRONTEND_URL =
    process.env.FRONTEND_URL || 'http://localhost:3000';

const getClientIP = (req) => {
    let ip =
        req.headers['x-forwarded-for']?.split(',')[0].trim() ||
        req.ip ||
        req.connection.remoteAddress ||
        '127.0.0.1';

    if (ip.includes('::ffff:')) {
        ip = ip.replace('::ffff:', '');
    }

    return ip;
};

// Generate NEXG + 7 Digit User ID
const generateUserId = async () => {
    let id;
    let exists = true;

    while (exists) {
        const random7Digit = Math.floor(
            1000000 + Math.random() * 9000000
        );

        id = `NEXG${random7Digit}`;

        const existsInReal = await User.exists({ userId: id });
        const existsInDummy = await DummyUser.exists({ userId: id });

        if (!existsInReal && !existsInDummy) {
            exists = false;
        }
    }

    return id;
};

const generateTransactionPassword = () => {
    return Math.floor(
        100000 + Math.random() * 900000
    ).toString();
};

// ====================== CHECK SPONSOR ======================

router.get('/check-sponsor/:id', async (req, res) => {
    try {
        const sponsorIdParam = String(req.params.id).trim();
        const searchId = new RegExp(
            '^' + sponsorIdParam + '$',
            'i'
        );

        let sponsor = await User.findOne({
            userId: searchId
        });

        if (!sponsor) {
            sponsor = await DummyUser.findOne({
                userId: searchId
            });
        }

        if (!sponsor) {
            return res.status(404).json({
                message: "❌ Invalid Sponsor ID"
            });
        }

        res.json({
            name: sponsor.name
        });

    } catch (err) {
        console.error("Check Sponsor Error:", err);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// ====================== REGISTER ======================

router.post(
    '/register',
    checkFeature('allowRegistrations'),
    async (req, res) => {
        try {
            const name = String(req.body.name || '').trim();
            const mobile = String(req.body.mobile || '').trim();
            const email = String(req.body.email || '')
                .trim()
                .toLowerCase();

            const country = String(req.body.country || '').trim();
            // const walletAddress = String(
            //     req.body.walletAddress || ''
            // ).trim();

            const password = String(req.body.password || '');
            const upi = String(req.body.upi || '').trim();
            const deviceId = String(req.body.deviceId || '').trim();
            const sponsorId = String(req.body.sponsorId || '').trim();

            const userIP = getClientIP(req);

            // ================= VALIDATIONS =================

            const nameRegex = /^[A-Za-z\s]{3,50}$/;

            if (!name || !nameRegex.test(name)) {
                return res.status(400).json({
                    message: 'Invalid Name. Only alphabets are allowed.'
                });
            }

            if (!country) {
                return res.status(400).json({
                    message: 'Country is required.'
                });
            }

            // if (!walletAddress) {
            //     return res.status(400).json({
            //         message: 'USDT BEP-20 Wallet Address is compulsory.'
            //     });
            // }

            // const walletRegex = /^0x[a-fA-F0-9]{40}$/;

            // if (!walletRegex.test(walletAddress)) {
            //     return res.status(400).json({
            //         message: 'Invalid USDT BEP-20 Address.'
            //     });
            // }

            const mobileRegex = /^[0-9]{10,15}$/;

            if (!mobile || !mobileRegex.test(mobile)) {
                return res.status(400).json({
                    message: 'Invalid Mobile Number.'
                });
            }

            if (!email || !email.endsWith('@gmail.com')) {
                return res.status(400).json({
                    message: 'Registration failed: Only Gmail is allowed.'
                });
            }

            if (!password || password.length < 6) {
                return res.status(400).json({
                    message: 'Password must be at least 6 characters long.'
                });
            }

            // ================= ANTI-BOT SECURITY =================

            const isLocalIP =
                userIP === '127.0.0.1' ||
                userIP === '::1';

            if (!isLocalIP) {
                const rule = await IpRule.findOne({
                    ipAddress: userIP
                });

                if (rule && rule.isBlocked) {
                    return res.status(403).json({
                        message: "Access Denied."
                    });
                }
            }

            if (deviceId) {
                const isDeviceBlocked =
                    await BlockedDevice.findOne({
                        deviceId
                    });

                if (isDeviceBlocked) {
                    return res.status(403).json({
                        message: "Device blocked."
                    });
                }
            }

            // ================= SPONSOR CHECK =================

            const userCount = await User.countDocuments();

            let actualSponsorId = null;

            if (userCount === 0) {
                actualSponsorId = sponsorId || 'ROOT';

            } else {
                if (!sponsorId) {
                    return res.status(400).json({
                        message: 'Sponsor ID is compulsory.'
                    });
                }

                actualSponsorId = sponsorId;

                const sponsorExists = await User.findOne({
                    userId: actualSponsorId
                });

                if (!sponsorExists) {
                    return res.status(400).json({
                        message: 'Invalid Sponsor ID.'
                    });
                }
            }

            // ================= CREATE USER =================

            const newUserId = await generateUserId();
            const txPassword = generateTransactionPassword();

            const user = new User({
                userId: newUserId,
                name,
                mobile,
                email,
                country,
                // walletAddress,
                upi,
                password: password,
                transactionPassword: txPassword,
                sponsorId: actualSponsorId,
                role: 'user',
                ipAddress: userIP,
                deviceId: deviceId || null
            });

            // IMPORTANT:
            // Registration only creates the account.
            // Global Single Leg placement is NOT done here.
            // Placement will happen after successful package top-up.

            await user.save();

            console.log(
                `[REGISTRATION] User registered without placement: ${user.userId}`
            );

            // ================= WELCOME EMAIL =================

            const frontendUrl = (
                process.env.FRONTEND_URL ||
                'https://nexaglobal.net'
            ).replace(/\/+$/, '');

           
// Escape user-provided values before inserting them into HTML
const escapeHtml = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

const safeName = escapeHtml(user.name);
const safeEmail = escapeHtml(user.email);
const safeUserId = escapeHtml(user.userId);
const safePassword = escapeHtml(password);
const safeTxPassword = escapeHtml(txPassword);
const loginUrl = `${frontendUrl}/login`;

sendEmail({
    email: user.email,

    subject: "🎉 Welcome to NEXA Global – Your Account is Ready!",

    html: `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>

    <body style="margin:0;padding:0;background:#080617;font-family:Arial,Helvetica,sans-serif;">

        <div style="max-width:600px;margin:25px auto;background:#111222;border:1px solid #37305e;border-radius:20px;overflow:hidden;">

            <!-- HEADER -->
            <div style="padding:38px 22px;text-align:center;background:linear-gradient(135deg,#39216f,#171536,#101b35);">

                <div style="display:inline-block;padding:10px 18px;border:1px solid rgba(190,170,255,.35);border-radius:14px;background:rgba(255,255,255,.06);">
                    <h1 style="margin:0;color:#ffffff;font-size:29px;letter-spacing:1px;">
                        NEXA <span style="color:#a991ff;">GLOBAL</span>
                    </h1>
                </div>

                <p style="margin:16px 0 0;color:#c9c0e9;font-size:14px;">
                    Welcome to Your New Journey
                </p>

                <div style="width:55px;height:3px;margin:20px auto 0;background:linear-gradient(90deg,#8962ff,#5de1f4);border-radius:5px;"></div>

            </div>

            <!-- BODY -->
            <div style="padding:30px 25px;">

                <h2 style="margin:0 0 15px;color:#f5f1ff;font-size:24px;">
                    🎉 Welcome, ${safeName}!
                </h2>

                <p style="color:#c1bad6;font-size:14px;line-height:1.8;">
                    Congratulations! Your NEXA Global account has been successfully created.
                    We are delighted to welcome you to our community.
                </p>

                <!-- ACCOUNT INFORMATION -->
                <div style="margin:25px 0;padding:22px;border:1px solid #37305e;border-radius:16px;background:#17162d;">

                    <h3 style="margin:0 0 20px;color:#bdaaff;font-size:17px;">
                        Your Account Information
                    </h3>

                    <p style="margin:13px 0;color:#c5bfd9;font-size:14px;">
                        <strong style="color:#aaa0c9;">User ID:</strong>
                        <span style="color:#65dff6;font-weight:bold;">${safeUserId}</span>
                    </p>

                    <p style="margin:13px 0;color:#c5bfd9;font-size:14px;">
                        <strong style="color:#aaa0c9;">Account Name:</strong>
                        ${safeName}
                    </p>

                    <p style="margin:13px 0;color:#c5bfd9;font-size:14px;">
                        <strong style="color:#aaa0c9;">Email:</strong>
                        ${safeEmail}
                    </p>

                </div>

                <!-- LOGIN CREDENTIALS -->
                <div style="margin:25px 0;padding:22px;border:1px solid rgba(137,98,255,.4);border-radius:16px;background:linear-gradient(145deg,#1b1938,#111222);">

                    <h3 style="margin:0 0 8px;color:#c3adff;font-size:18px;">
                        🔐 Your Login Credentials
                    </h3>

                    <p style="margin:0 0 20px;color:#aaa2c4;font-size:12px;line-height:1.6;">
                        Keep these details safe. You will need them to access and use your account.
                    </p>

                    <!-- USER ID -->
                    <div style="margin-bottom:15px;padding:15px;background:#0b0c19;border:1px solid #37305e;border-radius:12px;">
                        <p style="margin:0 0 8px;color:#a9a0c2;font-size:12px;">
                            USER ID
                        </p>
                        <p style="margin:0;color:#65dff6;font-size:16px;font-weight:bold;overflow-wrap:anywhere;">
                            ${safeUserId}
                        </p>
                    </div>

                    <!-- LOGIN PASSWORD -->
                    <div style="margin-bottom:15px;padding:15px;background:#0b0c19;border:1px solid #37305e;border-radius:12px;">
                        <p style="margin:0 0 8px;color:#a9a0c2;font-size:12px;">
                            LOGIN PASSWORD
                        </p>
                        <p style="margin:0;color:#ffffff;font-size:16px;font-weight:bold;overflow-wrap:anywhere;">
                            ${safePassword}
                        </p>
                    </div>

                    <!-- TRANSACTION PASSWORD -->
                    <div style="padding:15px;background:#0b0c19;border:1px solid #37305e;border-radius:12px;">
                        <p style="margin:0 0 8px;color:#a9a0c2;font-size:12px;">
                            TRANSACTION PASSWORD
                        </p>
                        <p style="margin:0;color:#c3adff;font-size:16px;font-weight:bold;overflow-wrap:anywhere;">
                            ${safeTxPassword}
                        </p>
                    </div>

                </div>

                <!-- SECURITY NOTICE -->
                <div style="margin:24px 0;padding:15px;border:1px solid rgba(245,158,11,.3);border-radius:12px;background:rgba(245,158,11,.06);">
                    <p style="margin:0;color:#f5c77a;font-size:12px;line-height:1.8;">
                        🔒 <strong>Security Notice:</strong>
                        Never share your login or transaction password with anyone.
                        Change your passwords if you believe they have been exposed.
                    </p>
                </div>

                <!-- LOGIN BUTTON -->
                <div style="text-align:center;margin:30px 0;">

                    <a href="${loginUrl}"
                       style="display:inline-block;padding:16px 35px;border-radius:13px;background:linear-gradient(110deg,#8962ff,#5b3de3);color:#ffffff;text-decoration:none;font-size:15px;font-weight:bold;">
                        LOGIN TO YOUR ACCOUNT →
                    </a>

                </div>

                <p style="color:#b9b1cf;font-size:13px;line-height:1.8;">
                    If you have any questions or need assistance, please contact our support team.
                </p>

                <p style="margin-top:25px;color:#f1edff;font-size:14px;line-height:1.8;">
                    Best Regards,<br>
                    <strong style="color:#a991ff;">NEXA Global Team</strong>
                </p>

            </div>

            <!-- FOOTER -->
            <div style="padding:23px 18px;text-align:center;background:#090817;border-top:1px solid #302951;">

                <p style="margin:0 0 9px;color:#d8d0ee;font-size:12px;">
                    © ${new Date().getFullYear()} NEXA Global. All Rights Reserved.
                </p>

                <p style="margin:0;color:#8981a5;font-size:11px;">
                    This is an automated account registration email.
                </p>

            </div>

        </div>

    </body>
    </html>
    `
}).catch(emailErr => {
    console.error(
        "⚠️ Welcome email failed:",
        emailErr.message
    );
});


            // ================= RESPONSE =================

            return res.status(201).json({
                message: 'User registered successfully.',
                userId: user.userId,
                name: user.name,
                transactionPassword: txPassword
            });

        } catch (err) {
            console.error('Register error:', err);

            return res.status(500).json({
                message: 'Server error.'
            });
        }
    }
);

// ====================== LOGIN ======================

router.post('/login', async (req, res) => {
    try {
        const { userId, password, deviceId } = req.body;

        const userIP = getClientIP(req);

        // User ID search
        const user = await User.findOne({
            userId: new RegExp(
                '^' + userId + '$',
                'i'
            )
        });

        if (!user) {
            return res.status(401).json({
                message: 'Invalid UserID or Password'
            });
        }

        // Account block check
        if (user.isBlocked) {
            return res.status(403).json({
                message: 'Your account has been blocked.'
            });
        }

        // Password check
        if (password !== user.password) {
            return res.status(401).json({
                message: 'Invalid UserID or Password'
            });
        }

        // IP limit check
        if (user.role !== 'admin') {
            const isLocalIP =
                userIP === '127.0.0.1' ||
                userIP === '::1';

            if (!isLocalIP) {
                const rule = await IpRule.findOne({
                    ipAddress: userIP
                });

                if (rule && rule.isBlocked) {
                    return res.status(403).json({
                        message: "Access Denied: Your IP has been blocked by the Administrator."
                    });
                }

                const allowedLimit =
                    (rule && rule.limit) ? rule.limit : 25;

                const uniqueUsersOnThisIP =
                    await LoginHistory.distinct(
                        'userId',
                        { ipAddress: userIP }
                    );

                if (
                    uniqueUsersOnThisIP.length >= allowedLimit &&
                    !uniqueUsersOnThisIP.includes(user.userId)
                ) {
                    return res.status(403).json({
                        message: `Access Denied: You have reached the maximum limit of ${allowedLimit} accounts per network.`
                    });
                }
            }
        }

        // Device fingerprint check
        if (deviceId) {
            const isDeviceBlocked =
                await BlockedDevice.findOne({
                    deviceId
                });

            if (isDeviceBlocked) {
                return res.status(403).json({
                    message: "Access Denied: Your device has been blocked due to a policy violation."
                });
            }
        }

        // Maintenance and security checks
        const settings = await Setting.findOne();

        if (settings) {
            if (
                settings.maintenanceMode &&
                user.role !== 'admin'
            ) {
                const whitelist = (
                    settings.maintenanceWhitelist || []
                ).map(String);

                if (!whitelist.includes(String(user.userId))) {
                    return res.status(503).json({
                        message: 'Maintenance Mode.'
                    });
                }
            }

            if (
                !settings.allowLogin &&
                user.role !== 'admin'
            ) {
                return res.status(403).json({
                    message: 'Login is disabled.'
                });
            }
        }

        // Update IP and device
        user.ipAddress = userIP;

        if (deviceId) {
            user.deviceId = deviceId;
        }

        await user.save();

        // Save Login History
        try {
            await LoginHistory.create({
                userId: user.userId,
                name: user.name,
                mobile: user.mobile || "N/A",
                ipAddress: userIP
            });

        } catch (hErr) {
            console.error(
                '❌ History Save Error:',
                hErr.message
            );
        }

        // Generate JWT token
        if (!JWT_SECRET) {
            throw new Error('JWT_SECRET is missing in environment variables.');
        }

        const token = jwt.sign(
            { id: user._id },
            JWT_SECRET,
            { expiresIn: '50m' }
        );

        return res.json({
            message: 'Login successfull',
            token,
            user: sanitizeUser(user)
        });

    } catch (err) {
        console.error("Login Error:", err);

        return res.status(500).json({
            message: 'Server error'
        });
    }
});

// ====================== FORGOT PASSWORD ======================

// ====================== PASSWORD RESET EMAIL HELPERS ======================

const escapeEmailHtml = (value = "") =>
    String(value).replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

const nexaglobalEmailShell = ({ title, subtitle, body, year }) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeEmailHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#080617;font-family:Arial,Helvetica,sans-serif;color:#f5f1ff;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#080617;padding:28px 12px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background:#100b29;border:1px solid #38276c;border-radius:18px;overflow:hidden;">
        <tr>
          <td align="center" style="padding:34px 24px;background:linear-gradient(135deg,#28145c,#11102f 65%,#073b50);">
            <div style="font-size:12px;font-weight:bold;letter-spacing:4px;color:#bca7ff;">NEXA GLOBAL</div>
            <h1 style="margin:18px 0 8px;font-size:26px;line-height:1.3;color:#ffffff;">${escapeEmailHtml(title)}</h1>
            <p style="margin:0;color:#c9c1e8;font-size:14px;line-height:1.6;">${escapeEmailHtml(subtitle)}</p>
          </td>
        </tr>
        <tr><td style="padding:30px 28px;color:#e9e4ff;font-size:15px;line-height:1.8;">
          ${body}
        </td></tr>
        <tr>
          <td align="center" style="padding:20px;background:#0b0820;border-top:1px solid #302353;color:#aaa0cb;font-size:12px;line-height:1.7;">
            © ${year} NEXA GLOBAL. All rights reserved.<br>
            This is an automated account security email. Please do not reply.
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

// ====================== FORGOT PASSWORD ======================

router.post('/forgot-password', checkFeature(), async (req, res) => {
    const userId = String(req.body?.userId || "").trim().toUpperCase();

    try {
        if (!userId) {
            return res.status(400).json({
                message: "Please enter your User ID."
            });
        }

        const user = await User.findOne({ userId });

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        if (!user.email) {
            return res.status(400).json({
                message: "No email address is registered with this account. Please contact support."
            });
        }

        // Daily limit: maximum 3 reset emails.
        const now = new Date();

        const startOfToday = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
        );

        if (
            !user.lastPasswordResetDate ||
            new Date(user.lastPasswordResetDate) < startOfToday
        ) {
            user.passwordResetCount = 0;
        }

        if ((user.passwordResetCount || 0) >= 3) {
            return res.status(429).json({
                message: "Daily limit reached. You can request only 3 password reset emails per day."
            });
        }

        // Generate secure reset token.
        const resetToken = crypto.randomBytes(32).toString("hex");

        user.resetToken = resetToken;
        user.resetTokenExpiry = Date.now() + 60 * 60 * 1000;

        user.passwordResetCount = (user.passwordResetCount || 0) + 1;
        user.lastPasswordResetDate = now;

        await user.save();

        const resetLink =
            `https://nexaglobal.net/reset-password/${encodeURIComponent(resetToken)}`;

        const safeName = escapeEmailHtml(user.name || "NEXA GLOBAL Member");
        const safeUserId = escapeEmailHtml(user.userId);
        const year = now.getFullYear();

        // FIRST EMAIL: Reset link email.
        const resetEmailBody = `
          <p style="margin:0 0 18px;">
            Hello <strong style="color:#c5adff;">${safeName}</strong>,
          </p>

          <p style="margin:0 0 20px;">
            We received a request to reset the login password for your NEXA GLOBAL account.
            Use the secure button below to choose a new password.
          </p>

          <div style="margin:22px 0;padding:18px;background:#191238;border:1px solid #44327d;border-radius:12px;">
            <div style="font-size:12px;color:#aaa0cb;text-transform:uppercase;letter-spacing:1px;">
              Account details
            </div>

            <p style="margin:9px 0 0;">
              <strong>User ID:</strong>
              <span style="color:#c5adff;">${safeUserId}</span>
            </p>

            <p style="margin:4px 0 0;">
              <strong>Account name:</strong> ${safeName}
            </p>
          </div>

          <div style="text-align:center;margin:30px 0;">
            <a href="${resetLink}"
               style="display:inline-block;padding:15px 30px;border-radius:9px;background:linear-gradient(100deg,#9874ff,#6650d8);color:#ffffff;text-decoration:none;font-weight:bold;">
              RESET LOGIN PASSWORD
            </a>
          </div>

          <div style="padding:16px;background:#211a35;border-left:4px solid #b89cff;border-radius:8px;">
            <strong style="color:#d4c5ff;">Security notice</strong>

            <p style="margin:6px 0 0;color:#c9c1e8;font-size:13px;">
              This link expires in 1 hour and can be used only once.
              Never share it with anyone. If you did not request this reset,
              ignore this email; your current password will remain unchanged.
            </p>
          </div>

          <p style="margin:22px 0 0;color:#bdb4dc;font-size:13px;">
            If the button does not open, copy this link into your browser:<br>
            <a href="${resetLink}" style="color:#bca7ff;word-break:break-all;">
              ${resetLink}
            </a>
          </p>

          <p style="margin:24px 0 0;">
            Regards,<br>
            <strong style="color:#c5adff;">NEXA GLOBAL Security Team</strong>
          </p>
        `;

        try {
            await sendEmail({
                email: user.email,
                subject: "NEXA GLOBAL | Your password reset link",
                html: nexaglobalEmailShell({
                    title: "Password Reset Request",
                    subtitle: "Secure access to your NEXA GLOBAL account",
                    body: resetEmailBody,
                    year
                })
            });

        } catch (emailError) {

            // Invalidate token if reset email could not be sent.
            user.resetToken = undefined;
            user.resetTokenExpiry = undefined;

            user.passwordResetCount = Math.max(
                0,
                (user.passwordResetCount || 1) - 1
            );

            await user.save();

            console.error("Password reset email failed:", emailError);

            return res.status(502).json({
                message: "We could not send the reset email. Please try again later."
            });
        }

        return res.json({
            message: "Password reset link sent successfully. Please check your registered email."
        });

    } catch (err) {
        console.error("Forgot password error:", err);

        return res.status(500).json({
            message: "Server error. Please try again later."
        });
    }
});


// ====================== RESET PASSWORD ======================

router.post('/reset-password/:token', async (req, res) => {

    const token = String(req.params?.token || "").trim();
    const newPassword = req.body?.newPassword;

    try {

        if (!token) {
            return res.status(400).json({
                message: "Invalid or expired reset link."
            });
        }

        if (!newPassword || String(newPassword).length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters long."
            });
        }

        const user = await User.findOne({
            resetToken: token,
            resetTokenExpiry: {
                $gt: Date.now()
            }
        });

        if (!user) {
            return res.status(400).json({
                message: "This password reset link is invalid, expired, or already used."
            });
        }

        // Update both passwords, preserving your existing behavior.
        user.password = newPassword;
        user.transactionPassword = newPassword;

        // Token can never be reused.
        user.resetToken = undefined;
        user.resetTokenExpiry = undefined;

        await user.save();


        // SECOND EMAIL: Password changed confirmation.
        // Actual password is never included in email or API response.

        try {

            const safeName = escapeEmailHtml(user.name || "NEXA GLOBAL Member");
            const safeUserId = escapeEmailHtml(user.userId);
            const year = new Date().getFullYear();

            const successEmailBody = `
              <p style="margin:0 0 18px;">
                Hello <strong style="color:#c5adff;">${safeName}</strong>,
              </p>

              <p style="margin:0 0 20px;">
                Your NEXA GLOBAL password reset has been completed successfully.
              </p>

              <div style="margin:22px 0;padding:18px;background:#191238;border:1px solid #44327d;border-radius:12px;">

                <div style="font-size:12px;color:#aaa0cb;text-transform:uppercase;letter-spacing:1px;">
                  Account details
                </div>

                <p style="margin:9px 0 0;">
                  <strong>User ID:</strong>
                  <span style="color:#c5adff;">${safeUserId}</span>
                </p>

                <p style="margin:4px 0 0;">
                  <strong>Login password:</strong> Updated successfully
                </p>

                <p style="margin:4px 0 0;">
                  <strong>Transaction password:</strong> Updated successfully
                </p>

              </div>

              <p style="margin:0 0 20px;color:#c9c1e8;font-size:13px;">
                For security, this email does not contain your password.
                If you did not make this change, contact NEXA GLOBAL support immediately.
              </p>

              <div style="text-align:center;margin:28px 0;">
                <a href="https://nexaglobal.net/login"
                   style="display:inline-block;padding:14px 28px;border-radius:9px;background:linear-gradient(100deg,#9874ff,#6650d8);color:#ffffff;text-decoration:none;font-weight:bold;">
                  GO TO LOGIN
                </a>
              </div>

              <p style="margin:24px 0 0;">
                Regards,<br>
                <strong style="color:#c5adff;">NEXA GLOBAL Security Team</strong>
              </p>
            `;

            await sendEmail({
                email: user.email,
                subject: "NEXA GLOBAL | Password changed successfully",
                html: nexaglobalEmailShell({
                    title: "Password Updated",
                    subtitle: "Your account security update is complete",
                    body: successEmailBody,
                    year
                })
            });

        } catch (emailError) {

            // Password has already been updated.
            // Email failure must not undo the password reset.
            console.error(
                "Password reset confirmation email failed:",
                emailError
            );
        }

        return res.json({
            message: "Password reset successful.",
            userId: user.userId
        });

    } catch (err) {
        console.error("Reset password error:", err);

        return res.status(500).json({
            message: "Server error. Please try again later."
        });
    }
});

// ====================== EXPORT ======================

module.exports = router;