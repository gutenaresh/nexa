
import React, { useState, useEffect, useCallback } from 'react';
import api from '../../api/axios';
import {
    Zap,
    RefreshCcw,
    Users,
    UserPlus,
    Target,
    Clock,
    Activity,
    Save,
    Power,
    RotateCw
} from 'lucide-react';

const IndiaBoostControl = () => {
    const [settings, setSettings] = useState({
        dailyDummyTarget: 50,
        intervalMinutes: 10,
        idsPerInterval: 2,
        automationEnabled: false
    });

    const [stats, setStats] = useState({
        realUsers: 0,
        dummyUsers: 0,
        totalUsers: 0,
        remaining: 0,
        lastRunAt: null
    });

    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [authorizationPassword, setAuthorizationPassword] = useState('');

    const getToken = () => localStorage.getItem('adminToken');

    const fetchSettings = useCallback(async () => {
        try {
            setFetching(true);

            const res = await api.get('/admin/demo-user-settings', {
                headers: {
                    Authorization: `Bearer ${getToken()}`
                }
            });

            const data = res.data || {};
            const currentSettings = data.settings || data;
            const currentStats = data.stats || {};

            setSettings({
                dailyDummyTarget: currentSettings.dailyDummyTarget ?? 50,
                intervalMinutes: currentSettings.intervalMinutes ?? 10,
                idsPerInterval: currentSettings.idsPerInterval ?? 2,
                automationEnabled: currentSettings.automationEnabled ?? false
            });

            setStats({
                realUsers: currentStats.realUsers ?? 0,
                dummyUsers: currentStats.dummyUsers ?? 0,
                totalUsers: currentStats.totalUsers ?? 0,
                remaining: currentStats.remaining ?? 0,
                lastRunAt: currentStats.lastRunAt ?? currentSettings.lastRunAt ?? null
            });
        } catch (error) {
            console.error('Failed to fetch Dummy User settings:', error);
            alert(
                error.response?.data?.message ||
                'Failed to load Dummy User settings.'
            );
        } finally {
            setFetching(false);
        }
    }, []);

    useEffect(() => {
        fetchSettings();
    }, [fetchSettings]);

    const handleChange = (field, value) => {
        setSettings(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleSave = async () => {
        const target = Number(settings.dailyDummyTarget);
        const interval = Number(settings.intervalMinutes);
        const perInterval = Number(settings.idsPerInterval);
        const token = getToken();

        if (!token) {
            alert('Admin session not found. Please log in again.');
            return;
        }

        if (
            !Number.isInteger(target) ||
            target < 0 ||
            !Number.isInteger(interval) ||
            interval < 1 ||
            !Number.isInteger(perInterval) ||
            perInterval < 1
        ) {
            alert('Please enter valid values. Target must be 0 or more; interval and IDs per run must be at least 1.');
            return;
        }

        if (!authorizationPassword) {
            alert('Please enter your Admin Login Password.');
            return;
        }

        if (!window.confirm('Are you sure you want to update Dummy User automation settings?')) {
            return;
        }

        try {
            setLoading(true);

            const res = await api.put(
                '/admin/demo-user-settings',
                {
                    dailyDummyTarget: target,
                    intervalMinutes: interval,
                    idsPerInterval: perInterval,
                    automationEnabled: Boolean(settings.automationEnabled),
                    authPassword: authorizationPassword
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            alert(res.data?.message || 'Dummy User settings updated successfully!');
            setAuthorizationPassword('');
            await fetchSettings();
        } catch (error) {
            console.error('Save Dummy User settings error:', error);
            alert(
                error.response?.data?.message ||
                'Failed to update Dummy User settings.'
            );
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (date) => {
        if (!date) return 'Not generated yet';

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) return 'Not available';

        return parsedDate.toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    };

    const StatCard = ({ title, value, icon: Icon, description }) => (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
                <div>
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        {title}
                    </p>
                    <h3 className="text-2xl font-black text-slate-800 mt-1">
                        {Number(value || 0).toLocaleString('en-IN')}
                    </h3>
                </div>
                <div className="bg-indigo-50 text-indigo-600 p-3 rounded-xl">
                    <Icon size={21} />
                </div>
            </div>
            {description && (
                <p className="text-[10px] text-slate-400 font-semibold mt-2">
                    {description}
                </p>
            )}
        </div>
    );

    if (fetching) {
        return (
            <div className="w-full flex items-center justify-center p-12 text-indigo-600">
                <RefreshCcw size={22} className="animate-spin mr-2" />
                <span className="text-sm font-bold">Loading Dummy User Settings...</span>
            </div>
        );
    }

    return (
        <div className="w-full space-y-6 animate-in fade-in duration-300">

            {/* HEADER */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <div className="flex items-center gap-2">
                        <div className="bg-indigo-600 text-white p-2 rounded-xl">
                            <Zap size={22} />
                        </div>
                        <h2 className="text-xl md:text-2xl font-black text-slate-800">
                            Dummy User Automation
                        </h2>
                    </div>
                    <p className="text-xs text-slate-500 mt-2">
                        Manage daily Dummy User ID generation and monitor today's global user count.
                    </p>
                </div>

                <button
                    onClick={fetchSettings}
                    disabled={fetching}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-50"
                >
                    <RotateCw size={15} />
                    Refresh Stats
                </button>
            </div>

            {/* TODAY STATS */}
            <div>
                <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-3">
                    Today's Global User Statistics
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                    <StatCard
                        title="Real Users Today"
                        value={stats.realUsers}
                        icon={Users}
                        description="New real user IDs today"
                    />

                    <StatCard
                        title="Dummy Users Today"
                        value={stats.dummyUsers}
                        icon={UserPlus}
                        description="Generated Dummy User IDs today"
                    />

                    <StatCard
                        title="Total IDs Today"
                        value={stats.totalUsers}
                        icon={Activity}
                        description="Real Users + Dummy Users"
                    />

                    <StatCard
                        title="Remaining Target"
                        value={stats.remaining}
                        icon={Target}
                        description="Dummy IDs remaining for today's target"
                    />
                </div>
            </div>

            {/* TARGET PROGRESS */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex justify-between items-center gap-3 mb-3">
                    <div>
                        <h3 className="font-black text-slate-800 text-sm">
                            Daily Dummy User Target
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-1">
                            Today's Dummy User generation progress
                        </p>
                    </div>

                    <span className="text-sm font-black text-indigo-600">
                        {stats.dummyUsers} / {settings.dailyDummyTarget}
                    </span>
                </div>

                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                        style={{
                            width: `${settings.dailyDummyTarget > 0
                                ? Math.min(
                                    100,
                                    (stats.dummyUsers / settings.dailyDummyTarget) * 100
                                )
                                : 0}%`
                        }}
                    />
                </div>

                <div className="flex justify-between mt-2 text-[10px] font-bold text-slate-400">
                    <span>0%</span>
                    <span>
                        {settings.dailyDummyTarget > 0
                            ? Math.min(
                                100,
                                Math.round(
                                    (stats.dummyUsers / settings.dailyDummyTarget) * 100
                                )
                            )
                            : 0}% Completed
                    </span>
                    <span>100%</span>
                </div>
            </div>

            {/* AUTOMATION SETTINGS */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-3">
                    <div>
                        <h3 className="font-black text-slate-800 text-sm uppercase tracking-wide">
                            Generation Settings
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-1">
                            Configure how Dummy User IDs are generated.
                        </p>
                    </div>

                    <span className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase ${
                        settings.automationEnabled
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                    }`}>
                        {settings.automationEnabled ? 'Automation ON' : 'Automation OFF'}
                    </span>
                </div>

                <div className="p-5 space-y-5">

                    {/* DAILY TARGET */}
                    <div>
                        <label className="flex items-center gap-2 text-xs font-black text-slate-600 mb-2">
                            <Target size={15} className="text-indigo-600" />
                            Daily Dummy User Target
                        </label>

                        <input
                            type="number"
                            min="0"
                            step="1"
                            value={settings.dailyDummyTarget}
                            onChange={(e) => handleChange('dailyDummyTarget', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-800 outline-none focus:border-indigo-500"
                            placeholder="Example: 50"
                        />

                        <p className="text-[10px] text-slate-400 mt-1">
                            Maximum Dummy User IDs to generate in one IST day.
                        </p>
                    </div>

                    {/* INTERVAL */}
                    <div>
                        <label className="flex items-center gap-2 text-xs font-black text-slate-600 mb-2">
                            <Clock size={15} className="text-indigo-600" />
                            Generation Interval (Minutes)
                        </label>

                        <input
                            type="number"
                            min="1"
                            step="1"
                            value={settings.intervalMinutes}
                            onChange={(e) => handleChange('intervalMinutes', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-800 outline-none focus:border-indigo-500"
                            placeholder="Example: 10"
                        />

                        <p className="text-[10px] text-slate-400 mt-1">
                            How often the automation checks and generates IDs.
                        </p>
                    </div>

                    {/* IDS PER INTERVAL */}
                    <div>
                        <label className="flex items-center gap-2 text-xs font-black text-slate-600 mb-2">
                            <UserPlus size={15} className="text-indigo-600" />
                            IDs Per Interval
                        </label>

                        <input
                            type="number"
                            min="1"
                            step="1"
                            value={settings.idsPerInterval}
                            onChange={(e) => handleChange('idsPerInterval', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-800 outline-none focus:border-indigo-500"
                            placeholder="Example: 2"
                        />

                        <p className="text-[10px] text-slate-400 mt-1">
                            Number of Dummy User IDs to create in each generation run.
                        </p>
                    </div>

                    {/* AUTOMATION TOGGLE */}
                    <div className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                        <div>
                            <div className="flex items-center gap-2 text-xs font-black text-slate-700">
                                <Power size={16} className="text-indigo-600" />
                                Enable Automatic Generation
                            </div>
                            <p className="text-[10px] text-slate-400 mt-1">
                                Turn OFF to stop automatic Dummy User creation.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => handleChange(
                                'automationEnabled',
                                !settings.automationEnabled
                            )}
                            className={`relative w-12 h-6 rounded-full transition-colors ${
                                settings.automationEnabled
                                    ? 'bg-emerald-500'
                                    : 'bg-slate-300'
                            }`}
                            aria-label="Toggle Dummy User automation"
                        >
                            <span
                                className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${
                                    settings.automationEnabled
                                        ? 'left-7'
                                        : 'left-1'
                                }`}
                            />
                        </button>
                    </div>

                    {/* ADMIN AUTHORIZATION PASSWORD */}
                    <div>
                        <label className="flex items-center gap-2 text-xs font-black text-slate-600 mb-2">
                            <Power size={15} className="text-indigo-600" />
                            Admin Login Password
                        </label>

                        <input
                            type="password"
                            autoComplete="current-password"
                            value={authorizationPassword}
                            onChange={(e) => setAuthorizationPassword(e.target.value)}
                            placeholder="Enter your Admin Login Password"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-800 outline-none focus:border-indigo-500"
                        />

                        <p className="text-[10px] text-slate-400 mt-1">
                            Enter the same password you use to log in to the Admin Panel.
                        </p>
                    </div>

                    {/* SAVE */}
                    <button
                        onClick={handleSave}
                        disabled={loading}
                        className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black text-xs uppercase tracking-widest py-3.5 px-6 rounded-xl transition-all shadow-sm"
                    >
                        {loading ? (
                            <>
                                <RefreshCcw size={15} className="animate-spin" />
                                Saving Settings...
                            </>
                        ) : (
                            <>
                                <Save size={15} />
                                Save Automation Settings
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* LAST RUN */}
            <div className="bg-slate-900 text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="bg-white/10 p-3 rounded-xl">
                        <Clock size={21} className="text-indigo-300" />
                    </div>
                    <div>
                        <p className="text-[10px] uppercase tracking-widest font-black text-slate-400">
                            Last Generation Run
                        </p>
                        <p className="text-sm font-bold mt-1">
                            {formatDate(stats.lastRunAt)}
                        </p>
                    </div>
                </div>

                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-300">
                    India Standard Time (IST)
                </span>
            </div>

            {/* IMPORTANT NOTE */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <p className="text-xs font-black text-amber-800 mb-1">
                    Important
                </p>
                <p className="text-[11px] leading-relaxed text-amber-700">
                    This control is only for generating Dummy User IDs. It does not create
                    packages, top-ups, wallet balances, payments or Dummy Transactions.
                    Dummy Users and Real Users must continue sharing the same global FIFO
                    placement sequence.
                </p>
            </div>
        </div>
    );
};

export default IndiaBoostControl;
