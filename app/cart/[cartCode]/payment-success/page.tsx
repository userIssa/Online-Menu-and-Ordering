'use client';

import { useEffect, useState, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';

function PaymentSuccessHandler() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const cartCode = (params.cartCode as string).toUpperCase();

  const reference = searchParams.get('reference') || searchParams.get('ref') || '';
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!reference) {
      setStatus('error');
      setErrorMessage('No payment reference found in URL.');
      return;
    }

    async function verify() {
      try {
        const verifyUrl = `/api/cart/${cartCode}/verify-payment?reference=${reference}`;
        const res = await fetch(verifyUrl);
        const data = await res.json();

        if (res.ok && data.success) {
          setStatus('success');
          setTimeout(() => {
            router.push(`/order/confirmed/${data.orderId}`);
          }, 1000);
        } else {
          setStatus('error');
          setErrorMessage(data.error || 'Payment verification failed.');
        }
      } catch (err) {
        console.error(err);
        setStatus('error');
        setErrorMessage('Failed to connect to verification server.');
      }
    }

    verify();
  }, [cartCode, reference]);

  return (
    <div className="bg-surface-container-lowest w-full max-w-md rounded-xl shadow-[0_16px_32px_rgba(46,49,50,0.12)] p-xl border border-surface-variant/30 text-center space-y-md">
      {status === 'verifying' && (
        <div className="space-y-md">
          <div className="inline-block w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <h2 className="font-sans text-headline-sm font-bold text-on-surface">Verifying Payment</h2>
          <p className="font-sans text-body-md text-on-surface-variant">
            Please wait while we confirm your payment reference with Paystack...
          </p>
        </div>
      )}

      {status === 'success' && (
        <div className="space-y-md success-checkmark-animation">
          <span className="material-symbols-outlined text-[64px] text-secondary">
            check_circle
          </span>
          <h2 className="font-sans text-headline-sm font-bold text-on-surface">Payment Verified</h2>
          <p className="font-sans text-body-md text-on-surface-variant">
            Thank you! Redirecting to your order confirmation summary...
          </p>
        </div>
      )}

      {status === 'error' && (
        <div className="space-y-md">
          <span className="material-symbols-outlined text-[64px] text-primary">
            error
          </span>
          <h2 className="font-sans text-headline-sm font-bold text-on-surface">Verification Error</h2>
          <p className="font-sans text-body-md text-on-surface-variant">{errorMessage}</p>
          <button
            onClick={() => router.push(`/cart/${cartCode}`)}
            className="w-full bg-primary text-on-primary font-bold py-3 rounded-lg shadow-sm hover:opacity-90 active:scale-95 duration-100"
          >
            Return to Cart
          </button>
        </div>
      )}
    </div>
  );
}

export default function PaymentSuccess() {
  return (
    <div className="bg-surface text-on-surface font-sans min-h-screen flex flex-col justify-center items-center p-gutter">
      <Suspense fallback={
        <div className="bg-surface-container-lowest w-full max-w-md rounded-xl p-xl text-center border border-surface-variant/30 shadow-md">
          <div className="inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-md text-on-surface-variant font-medium">Loading success handler...</p>
        </div>
      }>
        <PaymentSuccessHandler />
      </Suspense>
    </div>
  );
}
