import React, { useCallback, useEffect, useState } from 'react'
import {
    Calendar,
    CheckCircle2,
    Eye,
    EyeOff,
    KeyRound,
    Loader2,
    Mail,
    MapPin,
    Pencil,
    Save,
    ShieldCheck,
    User,
    X,
} from 'lucide-react'
import { Api } from '../../../contex/Api'

// Update these prefixes/paths to match your backend router & Api helper methods
const PROFILE_ENDPOINT = '/api/admin_auth/admin-profile'
const ADMIN_AUTH_BASE = '/api/admin_auth'
const FORGOT_PASSWORD_ENDPOINT = `${ADMIN_AUTH_BASE}/forgot-password`
const VERIFY_OTP_ENDPOINT = `${ADMIN_AUTH_BASE}/otpverify`
const CHANGE_PASSWORD_ENDPOINT = `${ADMIN_AUTH_BASE}/change-password`

const getInitials = (name = '') => {
    const parts = name.trim().split(/\s+/).filter(Boolean)
    if (parts.length === 0) return 'A'
    if (parts.length === 1) return parts[0][0].toUpperCase()
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const formatDate = (dateStr) => {
    if (!dateStr) return '—'
    return new Date(dateStr).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

const getApiError = (err, fallback) =>
    err?.response?.data?.message || err?.response?.data?.mesage || fallback

const EMPTY_PROFILE = {
    name: '',
    email: '',
    gender: 'MALE',
    street: '',
    city: '',
    state: '',
    pincode: '',
    role: 'Admin',
    createdAt: null,
}

const AdminProfile = ({ onProfileUpdated }) => {
    const [profile, setProfile] = useState(EMPTY_PROFILE)
    const [formData, setFormData] = useState(EMPTY_PROFILE)

    const [isLoading, setIsLoading] = useState(true)
    const [loadError, setLoadError] = useState(null)

    const [isEditing, setIsEditing] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [profileMsg, setProfileMsg] = useState({ type: '', text: '' })

    // 3-step OTP password reset flow: 'EMAIL' -> 'OTP' -> 'PASSWORD'
    const [passwordStep, setPasswordStep] = useState('EMAIL')
    const [otpEmail, setOtpEmail] = useState('')
    const [otp, setOtp] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPasswords, setShowPasswords] = useState({ next: false, confirm: false })
    const [isPasswordBusy, setIsPasswordBusy] = useState(false)
    const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' })

    const fetchProfile = useCallback(async () => {
        setIsLoading(true)
        setLoadError(null)
        try {
            const response = await Api.get(PROFILE_ENDPOINT)
            const data = response.data?.data || response.data?.admin || response.data || {}
            const normalized = {
                name: data.name || '',
                email: data.email || '',
                gender: data.gender || 'MALE',
                street: data.street || '',
                city: data.city || '',
                state: data.state || '',
                pincode: data.pincode ?? '',
                role: data.role || 'Admin',
                createdAt: data.createdAt || null,
            }
            setProfile(normalized)
            setFormData(normalized)
            setOtpEmail((prev) => prev || normalized.email)
        } catch (err) {
            console.error(err)
            setLoadError(getApiError(err, 'Failed to load admin profile.'))
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchProfile()
    }, [fetchProfile])

    const handleFieldChange = (e) => {
        const { name, value } = e.target
        setFormData((prev) => ({ ...prev, [name]: value }))
    }

    const handleCancelEdit = () => {
        setFormData(profile)
        setIsEditing(false)
        setProfileMsg({ type: '', text: '' })
    }

    const handleSaveProfile = async (e) => {
        e.preventDefault()
        setProfileMsg({ type: '', text: '' })

        if (!formData.name.trim()) {
            setProfileMsg({ type: 'error', text: 'Name is required.' })
            return
        }
        if (!formData.email.trim()) {
            setProfileMsg({ type: 'error', text: 'Email is required.' })
            return
        }

        const payload = {
            name: formData.name.trim(),
            email: formData.email.trim().toLowerCase(),
            gender: formData.gender,
            street: formData.street.trim(),
            city: formData.city.trim(),
            state: formData.state.trim(),
            pincode: formData.pincode === '' ? '' : Number(formData.pincode),
        }

        setIsSaving(true)
        try {
            const response = await Api.patch(PROFILE_ENDPOINT, payload)
            const updated = response.data?.data || response.data?.admin || payload
            const merged = { ...profile, ...updated }
            setProfile(merged)
            setFormData(merged)
            setOtpEmail(merged.email)
            setIsEditing(false)
            setProfileMsg({
                type: 'success',
                text: response.data?.message || 'Profile updated successfully.',
            })
            onProfileUpdated?.(merged)
        } catch (err) {
            console.error(err)
            setProfileMsg({
                type: 'error',
                text: getApiError(err, 'Failed to update profile.'),
            })
        } finally {
            setIsSaving(false)
        }
    }

    // Step 1: POST /forgot-password { email }
    const handleSendOtp = async (e) => {
        e?.preventDefault()
        setPasswordMsg({ type: '', text: '' })

        const trimmedEmail = otpEmail.trim()
        if (!trimmedEmail) {
            setPasswordMsg({ type: 'error', text: 'Please enter your email address.' })
            return
        }

        setIsPasswordBusy(true)
        try {
            const response = await Api.post(FORGOT_PASSWORD_ENDPOINT, { email: trimmedEmail })
            setOtp('')
            setPasswordStep('OTP')
            setPasswordMsg({
                type: 'success',
                text: response.data?.message || 'OTP sent successfully.',
            })
        } catch (err) {
            console.error(err)
            setPasswordMsg({
                type: 'error',
                text: getApiError(err, 'Failed to send OTP.'),
            })
        } finally {
            setIsPasswordBusy(false)
        }
    }

    // Step 2: POST /otpverify { email, otp }
    const handleVerifyOtp = async (e) => {
        e.preventDefault()
        setPasswordMsg({ type: '', text: '' })

        const trimmedOtp = otp.trim()
        if (!trimmedOtp) {
            setPasswordMsg({ type: 'error', text: 'Please enter the OTP sent to your email.' })
            return
        }

        setIsPasswordBusy(true)
        try {
            const response = await Api.post(VERIFY_OTP_ENDPOINT, {
                email: otpEmail.trim(),
                otp: trimmedOtp,
            })
            setPasswordStep('PASSWORD')
            setPasswordMsg({
                type: 'success',
                text: response.data?.message || 'OTP verified successfully.',
            })
        } catch (err) {
            console.error(err)
            setPasswordMsg({
                type: 'error',
                text: getApiError(err, 'Invalid OTP or OTP has expired.'),
            })
        } finally {
            setIsPasswordBusy(false)
        }
    }

    // Step 3: POST /change-password { email, otp, password }
    const handleChangePassword = async (e) => {
        e.preventDefault()
        setPasswordMsg({ type: '', text: '' })

        if (newPassword.length < 6) {
            setPasswordMsg({ type: 'error', text: 'New password must be at least 6 characters.' })
            return
        }
        if (newPassword !== confirmPassword) {
            setPasswordMsg({ type: 'error', text: 'Passwords do not match.' })
            return
        }

        setIsPasswordBusy(true)
        try {
            const response = await Api.post(CHANGE_PASSWORD_ENDPOINT, {
                email: otpEmail.trim(),
                otp: otp.trim(),
                password: newPassword,
            })
            setPasswordStep('EMAIL')
            setOtp('')
            setNewPassword('')
            setConfirmPassword('')
            setPasswordMsg({
                type: 'success',
                text: response.data?.message || 'Password changed successfully.',
            })
        } catch (err) {
            console.error(err)
            setPasswordMsg({
                type: 'error',
                text: getApiError(err, 'Failed to change password.'),
            })
        } finally {
            setIsPasswordBusy(false)
        }
    }

    const handleResetPasswordFlow = () => {
        setPasswordStep('EMAIL')
        setOtp('')
        setNewPassword('')
        setConfirmPassword('')
        setPasswordMsg({ type: '', text: '' })
    }

    if (isLoading) {
        return (
            <section className="h-full col-span-10 min-h-screen bg-[#f8fafc] flex items-center justify-center p-8">
                <div className="inline-flex items-center gap-2 text-sm text-slate-500">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Loading profile...</span>
                </div>
            </section>
        )
    }

    if (loadError) {
        return (
            <section className="h-full col-span-10 min-h-screen bg-[#f8fafc] flex items-center justify-center p-8">
                <div className="bg-white border border-slate-100 rounded-2xl p-8 text-center max-w-md w-full shadow-xs space-y-4">
                    <p className="text-sm text-rose-600 font-medium">{loadError}</p>
                    <button
                        type="button"
                        onClick={fetchProfile}
                        className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 cursor-pointer"
                    >
                        Retry
                    </button>
                </div>
            </section>
        )
    }

    return (
        <section className="h-full col-span-10 min-h-screen bg-[#f8fafc] text-slate-800 p-4 sm:p-6 md:p-8 font-sans">
            <div className="max-w-4xl mx-auto space-y-6">
                {/* Page Header */}
                <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                        Admin Profile
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        View and update your account details and password.
                    </p>
                </div>

                {/* Summary Banner */}
                <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                        <div className="w-16 h-16 rounded-2xl bg-slate-900 text-white text-xl font-bold flex items-center justify-center shrink-0">
                            {getInitials(profile.name)}
                        </div>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-xl font-bold text-slate-900 truncate">
                                    {profile.name || 'Admin'}
                                </h2>
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <ShieldCheck className="w-3 h-3" />
                                    {profile.role || 'Admin'}
                                </span>
                            </div>
                            <p className="text-sm text-slate-500 truncate mt-0.5">{profile.email || '—'}</p>
                            <p className="text-xs text-slate-400 inline-flex items-center gap-1 mt-1">
                                <Calendar className="w-3 h-3" />
                                Member since {formatDate(profile.createdAt)}
                            </p>
                        </div>
                    </div>

                    {!isEditing && (
                        <button
                            type="button"
                            onClick={() => {
                                setProfileMsg({ type: '', text: '' })
                                setIsEditing(true)
                            }}
                            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer self-start sm:self-auto"
                        >
                            <Pencil className="w-4 h-4" />
                            Edit Profile
                        </button>
                    )}
                </div>

                {/* Profile Details Card */}
                <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                        <h3 className="text-base font-bold text-slate-900">Personal & Address Details</h3>
                        {isEditing && (
                            <button
                                type="button"
                                onClick={handleCancelEdit}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                            >
                                <X className="w-3.5 h-3.5" />
                                Cancel
                            </button>
                        )}
                    </div>

                    <form onSubmit={handleSaveProfile} className="p-6 space-y-5">
                        {profileMsg.text && (
                            <div
                                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium border ${profileMsg.type === 'success'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-rose-50 text-rose-700 border-rose-200'
                                    }`}
                            >
                                {profileMsg.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                                <span>{profileMsg.text}</span>
                            </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Name */}
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="admin-name"
                                    className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5"
                                >
                                    <User className="w-3.5 h-3.5" />
                                    Full Name
                                </label>
                                {isEditing ? (
                                    <input
                                        id="admin-name"
                                        name="name"
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={handleFieldChange}
                                        className="h-10 px-3 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                                    />
                                ) : (
                                    <p className="text-sm font-medium text-slate-800 py-2">
                                        {profile.name || '—'}
                                    </p>
                                )}
                            </div>

                            {/* Email */}
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="admin-email"
                                    className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5"
                                >
                                    <Mail className="w-3.5 h-3.5" />
                                    Email Address
                                </label>
                                {isEditing ? (
                                    <input
                                        id="admin-email"
                                        name="email"
                                        type="email"
                                        required
                                        value={formData.email}
                                        onChange={handleFieldChange}
                                        className="h-10 px-3 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                                    />
                                ) : (
                                    <p className="text-sm font-medium text-slate-800 py-2">
                                        {profile.email || '—'}
                                    </p>
                                )}
                            </div>

                            {/* Gender */}
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="admin-gender"
                                    className="text-xs font-semibold uppercase tracking-wider text-slate-400"
                                >
                                    Gender
                                </label>
                                {isEditing ? (
                                    <select
                                        id="admin-gender"
                                        name="gender"
                                        value={formData.gender}
                                        onChange={handleFieldChange}
                                        className="h-10 px-3 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 cursor-pointer"
                                    >
                                        <option value="MALE">Male</option>
                                        <option value="FEMALE">Female</option>
                                    </select>
                                ) : (
                                    <p className="text-sm font-medium text-slate-800 py-2">
                                        {profile.gender || '—'}
                                    </p>
                                )}
                            </div>

                            {/* Street */}
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="admin-street"
                                    className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5"
                                >
                                    <MapPin className="w-3.5 h-3.5" />
                                    Street Address
                                </label>
                                {isEditing ? (
                                    <input
                                        id="admin-street"
                                        name="street"
                                        type="text"
                                        value={formData.street}
                                        onChange={handleFieldChange}
                                        className="h-10 px-3 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                                    />
                                ) : (
                                    <p className="text-sm font-medium text-slate-800 py-2">
                                        {profile.street || '—'}
                                    </p>
                                )}
                            </div>

                            {/* City */}
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="admin-city"
                                    className="text-xs font-semibold uppercase tracking-wider text-slate-400"
                                >
                                    City
                                </label>
                                {isEditing ? (
                                    <input
                                        id="admin-city"
                                        name="city"
                                        type="text"
                                        value={formData.city}
                                        onChange={handleFieldChange}
                                        className="h-10 px-3 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                                    />
                                ) : (
                                    <p className="text-sm font-medium text-slate-800 py-2">
                                        {profile.city || '—'}
                                    </p>
                                )}
                            </div>

                            {/* State */}
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="admin-state"
                                    className="text-xs font-semibold uppercase tracking-wider text-slate-400"
                                >
                                    State
                                </label>
                                {isEditing ? (
                                    <input
                                        id="admin-state"
                                        name="state"
                                        type="text"
                                        value={formData.state}
                                        onChange={handleFieldChange}
                                        className="h-10 px-3 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                                    />
                                ) : (
                                    <p className="text-sm font-medium text-slate-800 py-2">
                                        {profile.state || '—'}
                                    </p>
                                )}
                            </div>

                            {/* Pincode */}
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="admin-pincode"
                                    className="text-xs font-semibold uppercase tracking-wider text-slate-400"
                                >
                                    Pincode
                                </label>
                                {isEditing ? (
                                    <input
                                        id="admin-pincode"
                                        name="pincode"
                                        type="number"
                                        value={formData.pincode}
                                        onChange={handleFieldChange}
                                        className="h-10 px-3 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                                    />
                                ) : (
                                    <p className="text-sm font-medium text-slate-800 py-2">
                                        {profile.pincode || '—'}
                                    </p>
                                )}
                            </div>
                        </div>

                        {isEditing && (
                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                                <button
                                    type="button"
                                    disabled={isSaving}
                                    onClick={handleCancelEdit}
                                    className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSaving}
                                    className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                                >
                                    {isSaving ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Save className="w-4 h-4" />
                                    )}
                                    {isSaving ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        )}
                    </form>
                </div>

                {/* Change Password Card (OTP Flow) */}
                <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <KeyRound className="w-4 h-4 text-slate-500" />
                            <h3 className="text-base font-bold text-slate-900">Change Password</h3>
                        </div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            Step {passwordStep === 'EMAIL' ? '1' : passwordStep === 'OTP' ? '2' : '3'} of 3
                        </span>
                    </div>

                    <div className="p-6 space-y-4">
                        {passwordMsg.text && (
                            <div
                                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium border ${passwordMsg.type === 'success'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-rose-50 text-rose-700 border-rose-200'
                                    }`}
                            >
                                {passwordMsg.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                                <span>{passwordMsg.text}</span>
                            </div>
                        )}

                        {/* Step 1: Send OTP */}
                        {passwordStep === 'EMAIL' && (
                            <form onSubmit={handleSendOtp} className="space-y-4">
                                <p className="text-xs text-slate-500">
                                    We&apos;ll send a one-time password (OTP) to your registered email (valid for 5
                                    minutes).
                                </p>
                                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                                    <div className="flex-1 flex flex-col gap-1.5">
                                        <label
                                            htmlFor="otp-email"
                                            className="text-xs font-semibold uppercase tracking-wider text-slate-400"
                                        >
                                            Registered Email
                                        </label>
                                        <input
                                            id="otp-email"
                                            type="email"
                                            required
                                            value={otpEmail}
                                            onChange={(e) => setOtpEmail(e.target.value)}
                                            placeholder="admin@example.com"
                                            className="h-10 px-3 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={isPasswordBusy}
                                        className="inline-flex items-center justify-center gap-2 h-10 px-5 text-xs font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                                    >
                                        {isPasswordBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                                        {isPasswordBusy ? 'Sending...' : 'Send OTP'}
                                    </button>
                                </div>
                            </form>
                        )}

                        {/* Step 2: Verify OTP */}
                        {passwordStep === 'OTP' && (
                            <form onSubmit={handleVerifyOtp} className="space-y-4">
                                <p className="text-xs text-slate-500">
                                    Enter the OTP sent to <strong className="text-slate-800">{otpEmail}</strong>.
                                </p>
                                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                                    <div className="flex-1 flex flex-col gap-1.5">
                                        <label
                                            htmlFor="otp-code"
                                            className="text-xs font-semibold uppercase tracking-wider text-slate-400"
                                        >
                                            OTP Code
                                        </label>
                                        <input
                                            id="otp-code"
                                            type="text"
                                            required
                                            value={otp}
                                            onChange={(e) => setOtp(e.target.value)}
                                            placeholder="Enter OTP"
                                            className="h-10 px-3 rounded-xl border border-slate-200 text-sm font-mono tracking-widest bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={isPasswordBusy}
                                        className="inline-flex items-center justify-center gap-2 h-10 px-5 text-xs font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                                    >
                                        {isPasswordBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                                        {isPasswordBusy ? 'Verifying...' : 'Verify OTP'}
                                    </button>
                                </div>

                                <div className="flex items-center gap-4 text-xs">
                                    <button
                                        type="button"
                                        disabled={isPasswordBusy}
                                        onClick={handleSendOtp}
                                        className="font-semibold text-slate-700 hover:underline cursor-pointer disabled:opacity-50"
                                    >
                                        Resend OTP
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleResetPasswordFlow}
                                        className="text-slate-400 hover:text-slate-700 cursor-pointer"
                                    >
                                        Change email
                                    </button>
                                </div>
                            </form>
                        )}

                        {/* Step 3: Set New Password */}
                        {passwordStep === 'PASSWORD' && (
                            <form onSubmit={handleChangePassword} className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="flex flex-col gap-1.5">
                                        <label
                                            htmlFor="newPassword"
                                            className="text-xs font-semibold uppercase tracking-wider text-slate-400"
                                        >
                                            New Password
                                        </label>
                                        <div className="relative">
                                            <input
                                                id="newPassword"
                                                type={showPasswords.next ? 'text' : 'password'}
                                                required
                                                minLength={6}
                                                value={newPassword}
                                                onChange={(e) => setNewPassword(e.target.value)}
                                                className="w-full h-10 pl-3 pr-9 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setShowPasswords((prev) => ({ ...prev, next: !prev.next }))
                                                }
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                                            >
                                                {showPasswords.next ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-1.5">
                                        <label
                                            htmlFor="confirmPassword"
                                            className="text-xs font-semibold uppercase tracking-wider text-slate-400"
                                        >
                                            Confirm Password
                                        </label>
                                        <div className="relative">
                                            <input
                                                id="confirmPassword"
                                                type={showPasswords.confirm ? 'text' : 'password'}
                                                required
                                                minLength={6}
                                                value={confirmPassword}
                                                onChange={(e) => setConfirmPassword(e.target.value)}
                                                className="w-full h-10 pl-3 pr-9 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setShowPasswords((prev) => ({ ...prev, confirm: !prev.confirm }))
                                                }
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                                            >
                                                {showPasswords.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-end gap-3 pt-2">
                                    <button
                                        type="button"
                                        disabled={isPasswordBusy}
                                        onClick={handleResetPasswordFlow}
                                        className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isPasswordBusy}
                                        className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                                    >
                                        {isPasswordBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                                        {isPasswordBusy ? 'Updating...' : 'Update Password'}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </section>
    )
}

export default AdminProfile