'use server';

import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getApps, initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// Initialize Firebase Admin SDK
if (getApps().length === 0) {
  try {
    initializeApp({
      credential: applicationDefault(),
    });
  } catch (e) {
    console.error('Failed to initialize Firebase Admin SDK for customer portal:', e);
  }
}

const db = getFirestore();

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-06-20',
});

export async function POST(req: NextRequest) {
  try {
    const { uid } = await req.json();
    if (!uid) {
      return NextResponse.json({ error: 'Missing user ID' }, { status: 400 });
    }

    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const user = userDoc.data();
    if (!user?.stripeCustomerId) {
      return NextResponse.json({ error: 'No Stripe customer linked to this user' }, { status: 400 });
    }

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${process.env.NEXT_PUBLIC_APP_URL}/profile`,
    });

    return NextResponse.json({ url: portalSession.url });
  } catch (error: any) {
    console.error('Stripe Customer Portal Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
