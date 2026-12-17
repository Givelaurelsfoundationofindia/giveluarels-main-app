
import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axiosInstance from '../services/axiosConfig';
import { devLog, devWarn, devError } from '../utils/logger';

const PaymentResponseHandler = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [status, setStatus] = useState('processing');

    useEffect(() => {
        const handlePaymentResponse = async () => {
            try {
                // ✅ Get all params from URL (GET request from Easebuzz redirect)
                const txnid = searchParams.get('txnid');
                const status = searchParams.get('status');
                const easepayId = searchParams.get('easepayid') || searchParams.get('easepay_id');
                const registrationId = searchParams.get('udf1') || searchParams.get('registrationId');
                const amount = searchParams.get('amount');
                // Who registered this student ('BDM' or 'STUDENT') - forwarded from the
                // backend's Easebuzz-return redirect so /payment-success and
                // /payment-failure know which portal to route back to.
                const registeredByRole = searchParams.get('registeredByRole') || 'STUDENT';

                devLog('📥 Payment Response Handler called');
                devLog('   Transaction ID:', txnid);
                devLog('   Status:', status);
                devLog('   Easepay ID:', easepayId);
                devLog('   Registration ID:', registrationId);
                devLog('   Amount:', amount);

                // ✅ Validate required fields
                if (!txnid) {
                    devError('❌ Missing transaction ID');
                    setError('Transaction ID is missing. Please contact support.');
                    setLoading(false);
                    setStatus('error');
                   
                    // Redirect to dashboard after 3 seconds
                    setTimeout(() => navigate('/student/dashboard', { replace: true }), 3000);
                    return;
                }

                // ✅ Check if payment was successful
                const isSuccess = status === 'success' ||
                                status === 'SUCCESS' ||
                                status === '1' ||
                                status === 'true';

                // ✅ If payment successful, update backend status
                if (isSuccess) {
                    try {
                        devLog('✅ Payment successful! Updating backend...');
                       
                        // Find registration ID if not in URL
                        let regId = registrationId;
                        if (!regId) {
                            // Try to get from session
                            regId = sessionStorage.getItem('registrationId');
                        }
                       
                        // ✅ If still no regId, try to get from local storage
                        if (!regId) {
                            regId = localStorage.getItem('registrationId');
                        }

                        // ✅ Validate we have a registration ID
                        if (!regId) {
                            devWarn('⚠️ No registration ID found, using txnid as fallback');
                            regId = txnid;
                        }

                        // Update payment status in backend
                        const updateResponse = await axiosInstance.post('/payment/update-status', {
                            registrationId: regId || '',
                            txnid: txnid,
                            paymentStatus: 'SUCCESS',
                            easepayId: easepayId || ''
                        });

                        devLog('✅ Backend updated:', updateResponse.data);

                        if (updateResponse.data.success) {
                            // Store in session
                            sessionStorage.setItem('paymentCompleted', 'true');
                            sessionStorage.setItem('paymentStatus', 'SUCCESS');
                            sessionStorage.setItem('txnid', txnid);
                            if (regId) {
                                sessionStorage.setItem('registrationId', regId);
                            }
                            if (easepayId) {
                                sessionStorage.setItem('easepayId', easepayId);
                            }
                            if (amount) {
                                sessionStorage.setItem('paymentAmount', amount);
                            }

                            // ✅ Redirect to success page with all params
                            const queryParams = new URLSearchParams();
                            queryParams.set('txnid', txnid);
                            queryParams.set('status', 'SUCCESS');
                            if (regId) queryParams.set('registrationId', regId);
                            if (easepayId) queryParams.set('easepayid', easepayId);
                            if (amount) queryParams.set('amount', amount);
                            queryParams.set('registeredByRole', registeredByRole);

                            // Redirect to success page
                            navigate(`/payment-success?${queryParams.toString()}`, { replace: true });
                        } else {
                            // Backend update failed
                            devError('❌ Backend update failed:', updateResponse.data);
                            setError(updateResponse.data.message || 'Failed to update payment status. Please contact support.');
                            setLoading(false);
                            setStatus('error');
                           
                            // Still redirect to success if payment was successful
                            // but backend update failed (network issue)
                            const queryParams = new URLSearchParams();
                            queryParams.set('txnid', txnid);
                            queryParams.set('status', 'SUCCESS');
                            if (regId) queryParams.set('registrationId', regId);
                            if (easepayId) queryParams.set('easepayid', easepayId);
                            if (amount) queryParams.set('amount', amount);
                            queryParams.set('registeredByRole', registeredByRole);

                            setTimeout(() => {
                                navigate(`/payment-success?${queryParams.toString()}`, { replace: true });
                            }, 3000);
                        }
                       
                    } catch (error) {
                        devError('❌ Error updating backend:', error);
                        setError('Failed to verify payment. Please contact support.');
                        setLoading(false);
                        setStatus('error');
                       
                        // ✅ Even if backend update fails, redirect to success if payment was successful
                        // This handles cases where backend is temporarily unavailable
                        const queryParams = new URLSearchParams();
                        queryParams.set('txnid', txnid);
                        queryParams.set('status', 'SUCCESS');
                        if (registrationId) queryParams.set('registrationId', registrationId);
                        if (easepayId) queryParams.set('easepayid', easepayId);
                        if (amount) queryParams.set('amount', amount);
                        queryParams.set('registeredByRole', registeredByRole);

                        setTimeout(() => {
                            navigate(`/payment-success?${queryParams.toString()}`, { replace: true });
                        }, 3000);
                    }
                } else {
                    // ❌ Payment failed
                    devLog('❌ Payment failed or cancelled');
                    setError('Payment was not successful. Please try again.');
                    setLoading(false);
                    setStatus('failed');
                   
                    // Redirect to failure page with params
                    const queryParams = new URLSearchParams();
                    queryParams.set('txnid', txnid);
                    queryParams.set('status', 'FAILED');
                    if (registrationId) queryParams.set('registrationId', registrationId);
                    if (easepayId) queryParams.set('easepayid', easepayId);
                    if (amount) queryParams.set('amount', amount);
                    queryParams.set('registeredByRole', registeredByRole);

                    setTimeout(() => {
                        navigate(`/payment-failure?${queryParams.toString()}`, { replace: true });
                    }, 2000);
                }

            } catch (error) {
                devError('❌ Payment response error:', error);
                setError('An unexpected error occurred. Please try again.');
                setLoading(false);
                setStatus('error');
                setTimeout(() => navigate('/student/dashboard', { replace: true }), 3000);
            }
        };

        handlePaymentResponse();
    }, [searchParams, navigate]);

    // ============================================
    // RENDER FUNCTIONS
    // ============================================

    // Loading State
    if (loading) {
        return (
            <div style={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #f8fafc 0%, #eef2f7 100%)',
                padding: '20px'
            }}>
                <div style={{
                    background: 'white',
                    padding: '50px 40px',
                    borderRadius: '20px',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
                    maxWidth: '480px',
                    width: '100%',
                    textAlign: 'center'
                }}>
                    <div style={{ fontSize: '60px', marginBottom: '20px' }}>⏳</div>
                    <h2 style={{ color: '#1a237e', marginBottom: '10px' }}>Processing Payment</h2>
                    <p style={{ color: '#666' }}>Please wait while we confirm your payment...</p>
                    <div style={{ marginTop: '20px' }}>
                        <div style={{
                            width: '40px',
                            height: '40px',
                            border: '4px solid #e5e7eb',
                            borderTopColor: '#2563eb',
                            borderRadius: '50%',
                            animation: 'spin 1s linear infinite',
                            margin: '0 auto'
                        }}></div>
                    </div>
                    <p style={{ color: '#999', fontSize: '12px', marginTop: '15px' }}>
                        Do not close this window or press back
                    </p>
                    <style>{`
                        @keyframes spin {
                            to { transform: rotate(360deg); }
                        }
                    `}</style>
                </div>
            </div>
        );
    }

    // Error State
    if (error) {
        return (
            <div style={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #f8fafc 0%, #eef2f7 100%)',
                padding: '20px'
            }}>
                <div style={{
                    background: 'white',
                    padding: '50px 40px',
                    borderRadius: '20px',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
                    maxWidth: '480px',
                    width: '100%',
                    textAlign: 'center'
                }}>
                    <div style={{
                        fontSize: '60px',
                        marginBottom: '20px'
                    }}>
                        {status === 'failed' ? '❌' : '⚠️'}
                    </div>
                    <h2 style={{
                        color: status === 'failed' ? '#d32f2f' : '#f59e0b',
                        marginBottom: '10px'
                    }}>
                        {status === 'failed' ? 'Payment Failed' : 'Payment Processing Issue'}
                    </h2>
                    <p style={{ color: '#666' }}>{error}</p>
                    <div style={{ marginTop: '20px' }}>
                        <div style={{
                            width: '40px',
                            height: '40px',
                            border: '3px solid #e5e7eb',
                            borderTopColor: '#1a237e',
                            borderRadius: '50%',
                            animation: 'spin 1s linear infinite',
                            margin: '0 auto'
                        }}></div>
                    </div>
                    <p style={{ color: '#999', fontSize: '14px', marginTop: '15px' }}>
                        Redirecting...
                    </p>
                </div>
            </div>
        );
    }

    // Fallback - should not reach here
    return null;
};

export default PaymentResponseHandler;