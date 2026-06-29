'use client';

import { useState, useEffect, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';

function MockPaymentForm() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const cartCode = (params.cartCode as string).toUpperCase();

  const reference = searchParams.get('ref') || '';
  const type = searchParams.get('type') || 'full';
  const sessionId = searchParams.get('sessionId') || '';
  const amount = Number(searchParams.get('amount') || 0);

  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'failed'>('idle');

  const handleProcessPayment = async () => {
    setProcessing(true);
    setStatus('processing');
    
    // Simulate short network delay
    await new Promise((resolve) => setTimeout(resolve, 1500));

    try {
      const verifyUrl = `/api/cart/${cartCode}/verify-payment?reference=${reference}&type=${type}&sessionId=${sessionId}&amount=${amount}`;
      const res = await fetch(verifyUrl);
      const data = await res.json();

      if (res.ok && data.success) {
        setStatus('success');
        // Redirect to order confirmation page
        setTimeout(() => {
          router.push(`/order/confirmed/${data.orderId}`);
        }, 1000);
      } else {
        setStatus('failed');
        alert(data.error || 'Simulated payment processing failed');
      }
    } catch (e) {
      console.error(e);
      setStatus('failed');
      alert('Network error verifying simulated payment');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="bg-surface-container-lowest w-full max-w-md rounded-xl shadow-[0_16px_32px_rgba(46,49,50,0.12)] p-xl border border-surface-variant/30 text-center space-y-lg">
      <div className="space-y-sm">
        <span className="material-symbols-outlined text-[64px] text-secondary">
          monetization_on
        </span>
        <h2 className="font-sans text-headline-md font-extrabold text-on-surface">
          Paystack Sandbox Simulator
        </h2>
        <p className="font-sans text-body-md text-on-surface-variant">
          Mock payment processor for testing the group dining ordering flow.
        </p>
      </div>

      <div className="bg-surface-container-low p-md rounded-xl text-left font-sans text-body-md space-y-sm border border-surface-variant/30">
        <div className="flex justify-between">
          <span className="text-on-surface-variant font-medium">Cart Code:</span>
          <span className="font-bold text-on-surface">{cartCode}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-on-surface-variant font-medium">Payment Type:</span>
          <span className="font-bold text-primary capitalize">{type} Checkout</span>
        </div>
        <div className="flex justify-between">
          <span className="text-on-surface-variant font-medium">Reference:</span>
          <span className="font-mono text-xs">{reference}</span>
        </div>
        <div className="flex justify-between pt-sm border-t border-surface-variant/30">
          <span className="text-on-surface-variant font-bold">Total Amount:</span>
          <span className="font-extrabold text-primary text-headline-sm">₦{amount.toLocaleString()}</span>
        </div>
      </div>

      <div className="space-y-sm pt-sm">
        {status === 'idle' && (
          <button
            onClick={handleProcessPayment}
            className="w-full bg-secondary hover:bg-secondary-fixed-dim text-on-secondary hover:text-on-secondary-fixed font-sans text-headline-sm font-extrabold py-4 rounded-xl shadow-md active:scale-95 transition-all flex items-center justify-center gap-sm"
          >
            <span>Complete Simulated Payment</span>
            <span className="material-symbols-outlined text-[18px]">lock</span>
          </button>
        )}

        {status === 'processing' && (
          <div className="w-full bg-surface-container py-4 rounded-xl text-on-surface-variant flex items-center justify-center gap-md font-bold">
            <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            <span>Processing Transaction...</span>
          </div>
        )}

        {status === 'success' && (
          <div className="w-full bg-secondary-fixed text-on-secondary-fixed py-4 rounded-xl flex items-center justify-center gap-md font-extrabold">
            <span className="material-symbols-outlined">check_circle</span>
            <span>Payment Approved! Redirecting...</span>
          </div>
        )}

        {status === 'failed' && (
          <button
            onClick={handleProcessPayment}
            className="w-full bg-primary text-on-primary font-sans text-headline-sm font-bold py-4 rounded-xl active:scale-95 transition-all"
          >
            Retry Payment
          </button>
        )}

        <button
          onClick={() => router.back()}
          disabled={processing}
          className="w-full bg-transparent border-2 border-primary/10 text-primary hover:bg-primary-fixed/20 py-2.5 rounded-lg font-bold"
        >
          Cancel and Return
        </button>
      </div>
    </div>
  );
}

export default function MockPayment() {
  return (
    <div className="bg-surface text-on-surface font-sans min-h-screen flex flex-col justify-center items-center p-gutter">
      <Suspense fallback={
        <div className="bg-surface-container-lowest w-full max-w-md rounded-xl p-xl text-center border border-surface-variant/30 shadow-md">
          <div className="inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-md text-on-surface-variant font-medium">Loading simulator...</p>
        </div>
      }>
        <MockPaymentForm />
      </Suspense>
    </div>
  );
}
