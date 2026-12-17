// src/utils/paymentUtils.js

/**
 * Get fee amount based on school type
 * @param {string} schoolType - Type of school (Government/Private)
 * @returns {number} - Fee amount in INR
 */
export const getFeeAmount = (schoolType) => {
    if (!schoolType) return 99;
    const lowerType = schoolType.toLowerCase();
    if (lowerType.includes('government') || lowerType.includes('govt')) return 99;
    if (lowerType.includes('private')) return 299;
    return 99;
};

// Alias kept for older imports (StudentDashboard)
export const getPaymentAmount = getFeeAmount;

/**
 * Format currency amount in INR
 * @param {number} amount - Amount to format
 * @returns {string} - Formatted currency string
 */
export const formatCurrency = (amount) => {
    if (!amount && amount !== 0) return '₹0';
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount);
};

/**
 * Check if payment is completed
 * @param {object} payment - Payment object
 * @returns {boolean} - True if payment is completed
 */
export const isPaymentCompleted = (payment) => {
    if (!payment) return false;
    const status = payment.paymentStatus || payment.status;
    return status === 'SUCCESS' || status === 'success' || status === 'COMPLETED';
};

/**
 * Check if payment is pending
 * @param {object} payment - Payment object
 * @returns {boolean} - True if payment is pending
 */
export const isPaymentPending = (payment) => {
    if (!payment) return true;
    const status = payment.paymentStatus || payment.status;
    return status === 'PENDING' || status === 'pending' || status === 'CREATED' || !status;
};

/**
 * Check if payment failed
 * @param {object} payment - Payment object
 * @returns {boolean} - True if payment failed
 */
export const isPaymentFailed = (payment) => {
    if (!payment) return false;
    const status = payment.paymentStatus || payment.status;
    return status === 'FAILED' || status === 'failed' || status === 'FAILURE';
};

/**
 * Get payment status label with color
 * @param {string} status - Payment status
 * @returns {object} - { label, color, bgColor }
 */
export const getPaymentStatusInfo = (status) => {
    if (!status) {
        return { label: 'Pending', color: '#f59e0b', bgColor: '#fef3c7' };
    }
    
    const normalizedStatus = status.toUpperCase();
    
    switch (normalizedStatus) {
        case 'SUCCESS':
        case 'COMPLETED':
            return { label: '✅ Success', color: '#22c55e', bgColor: '#dcfce7' };
        case 'FAILED':
        case 'FAILURE':
            return { label: '❌ Failed', color: '#ef4444', bgColor: '#fee2e2' };
        case 'PENDING':
        case 'CREATED':
            return { label: '⏳ Pending', color: '#f59e0b', bgColor: '#fef3c7' };
        default:
            return { label: 'Unknown', color: '#6b7280', bgColor: '#f3f4f6' };
    }
};

/**
 * Generate a random transaction ID
 * @param {string} prefix - Prefix for the transaction ID
 * @returns {string} - Transaction ID
 */
export const generateTxnId = (prefix = 'GTST') => {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `${prefix}${timestamp}${random}`;
};

/**
 * Validate payment amount
 * @param {number|string} amount - Amount to validate
 * @returns {boolean} - True if amount is valid
 */
export const isValidAmount = (amount) => {
    const num = Number(amount);
    return !isNaN(num) && num > 0 && num <= 1000000;
};

/**
 * Get payment summary
 * @param {object} registration - Registration object
 * @param {object} payment - Payment object
 * @returns {object} - Payment summary
 */
export const getPaymentSummary = (registration, payment) => {
    const schoolType = registration?.schoolType || 'Government School';
    const fee = getFeeAmount(schoolType);
    
    return {
        schoolType: schoolType,
        fee: fee,
        paid: payment?.amount || 0,
        status: payment?.paymentStatus || 'PENDING',
        balance: fee - (payment?.amount || 0),
        isComplete: isPaymentCompleted(payment),
        txnId: payment?.txnid || null,
        paymentDate: payment?.paymentDate || null
    };
};

/**
 * Format date for display
 * @param {string|Date} date - Date to format
 * @returns {string} - Formatted date string
 */
export const formatPaymentDate = (date) => {
    if (!date) return 'N/A';
    const d = new Date(date);
    if (isNaN(d.getTime())) return 'Invalid Date';
    return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};

/**
 * Get payment history status
 * @param {Array} payments - Array of payment objects
 * @returns {object} - Payment history summary
 */
export const getPaymentHistoryStatus = (payments) => {
    if (!payments || payments.length === 0) {
        return {
            total: 0,
            successful: 0,
            failed: 0,
            pending: 0,
            lastPayment: null
        };
    }

    let successful = 0;
    let failed = 0;
    let pending = 0;
    let lastPayment = null;

    payments.forEach(payment => {
        const status = payment.paymentStatus || payment.status;
        if (status === 'SUCCESS' || status === 'success') {
            successful++;
        } else if (status === 'FAILED' || status === 'failed') {
            failed++;
        } else {
            pending++;
        }

        if (!lastPayment || new Date(payment.createdAt) > new Date(lastPayment.createdAt)) {
            lastPayment = payment;
        }
    });

    return {
        total: payments.length,
        successful,
        failed,
        pending,
        lastPayment
    };
};

/**
 * Check if user can make payment
 * @param {object} registration - Registration object
 * @param {object} payment - Payment object
 * @returns {boolean} - True if payment can be made
 */
export const canMakePayment = (registration, payment) => {
    if (!registration) return false;
    if (isPaymentCompleted(payment)) return false;
    if (isPaymentPending(payment) && payment?.txnid) return false; // Already has pending payment
    return true;
};

/**
 * Get payment error message
 * @param {object} error - Error object
 * @returns {string} - User-friendly error message
 */
export const getPaymentErrorMessage = (error) => {
    if (!error) return 'An unknown error occurred';
    
    if (error.response) {
        const status = error.response.status;
        const data = error.response.data;
        
        if (status === 400) return 'Invalid payment request. Please check your details.';
        if (status === 401) return 'Please login again to continue.';
        if (status === 403) return 'You are not authorized to make this payment.';
        if (status === 404) return 'Payment service not found. Please contact support.';
        if (status === 409) return 'A payment is already in progress.';
        if (status === 500) return 'Server error. Please try again later.';
        
        return data?.message || data?.error || 'Payment failed. Please try again.';
    }
    
    if (error.request) {
        return 'Network error. Please check your internet connection.';
    }
    
    return error.message || 'Payment failed. Please try again.';
};

/**
 * Get GST amount
 * @param {number} amount - Base amount
 * @param {number} gstRate - GST rate in percentage
 * @returns {number} - GST amount
 */
export const getGstAmount = (amount, gstRate = 18) => {
    const num = Number(amount);
    if (isNaN(num) || num <= 0) return 0;
    return (num * gstRate) / 100;
};

/**
 * Get total amount including GST
 * @param {number} amount - Base amount
 * @param {number} gstRate - GST rate in percentage
 * @returns {number} - Total amount
 */
export const getTotalWithGst = (amount, gstRate = 18) => {
    const num = Number(amount);
    if (isNaN(num) || num <= 0) return 0;
    return num + (num * gstRate) / 100;
};

/**
 * Check if payment is in progress
 * @param {object} payment - Payment object
 * @returns {boolean} - True if payment is in progress
 */
export const isPaymentInProgress = (payment) => {
    if (!payment) return false;
    const status = payment.paymentStatus || payment.status;
    return status === 'CREATED' || status === 'PENDING' || status === 'processing';
};

/**
 * Get payment retry status
 * @param {object} payment - Payment object
 * @returns {object} - { canRetry, message }
 */
export const getPaymentRetryStatus = (payment) => {
    if (!payment) {
        return { canRetry: true, message: 'No payment found. Please make a payment.' };
    }

    const status = payment.paymentStatus || payment.status;
    const createdAt = new Date(payment.createdAt);
    const now = new Date();
    const hoursDiff = (now - createdAt) / (1000 * 60 * 60);

    if (status === 'SUCCESS' || status === 'success') {
        return { canRetry: false, message: 'Payment already completed successfully.' };
    }

    if (status === 'FAILED' || status === 'failed') {
        return { 
            canRetry: hoursDiff < 24, 
            message: hoursDiff < 24 
                ? 'Payment failed. You can retry now.' 
                : 'Payment failed more than 24 hours ago. Please contact support.' 
        };
    }

    if (status === 'PENDING' || status === 'CREATED') {
        return { 
            canRetry: hoursDiff > 1, 
            message: hoursDiff > 1 
                ? 'Payment is pending for more than 1 hour. You can try again.' 
                : 'Payment is still processing. Please wait.' 
        };
    }

    return { canRetry: true, message: 'You can try making a payment.' };
};

export default {
    getFeeAmount,
    formatCurrency,
    isPaymentCompleted,
    isPaymentPending,
    isPaymentFailed,
    getPaymentStatusInfo,
    generateTxnId,
    isValidAmount,
    getPaymentSummary,
    formatPaymentDate,
    getPaymentHistoryStatus,
    canMakePayment,
    getPaymentErrorMessage,
    getGstAmount,
    getTotalWithGst,
    isPaymentInProgress,
    getPaymentRetryStatus
};