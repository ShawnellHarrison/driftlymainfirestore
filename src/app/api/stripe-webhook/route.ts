'use server';

import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getApps, initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

// Safely initialize Firebase Admin SDK
if (getApps().length === 0) {
  try {
    initializeApp({
      credential: applicationDefault(),
    });
  } catch (e) {
    console.error('Failed to initialize Firebase Admin in webhook:', e);
  }
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-06-20',
});

const db = getFirestore();

export async function POST(req: NextRequest) {
  const sig = req.headers.get('stripe-signature');
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret || !sig) {
    console.error('Webhook secret or signature missing.');
    return NextResponse.json({ error: 'Webhook secret or signature missing' }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    const rawBody = await req.text();
    event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
  } catch (err: any) {
    console.error(`Webhook signature verification failed: ${err.message}`);
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  try {
    switch (event.type) {
      // User has successfully paid and started a subscription
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const uid = session.client_reference_id; // Get uid from the checkout session
        const stripeCustomerId = session.customer as string;

        if (!uid) {
            console.error('Webhook Error: Missing client_reference_id (uid) in checkout session.');
            break;
        }

        // Set custom claim to grant "Pro" access
        await getAuth().setCustomUserClaims(uid, { isPro: true });
        
        // Update user's document in Firestore with Stripe customer ID
        await db.collection('users').doc(uid).set(
          { stripeCustomerId },
          { merge: true }
        );
        console.log(`✅ User ${uid} upgraded to Pro. Stripe Customer ID: ${stripeCustomerId}`);
        break;
      }
      
      // User's subscription has ended (cancelled or payment failed)
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const stripeCustomerId = subscription.customer as string;
        
        // Find user by their stripe customer ID
        const userQuery = await db.collection('users').where('stripeCustomerId', '==', stripeCustomerId).limit(1).get();
        if (!userQuery.empty) {
            const userDoc = userQuery.docs[0];
            // Revoke "Pro" access by removing the custom claim
            await getAuth().setCustomUserClaims(userDoc.id, { isPro: false });
            console.log(`User ${userDoc.id}'s subscription ended. "Pro" access revoked.`);
        } else {
             console.error(`Could not find user with Stripe Customer ID: ${stripeCustomerId}`);
        }
        break;
      }
      
      default:
        // console.log(`Unhandled event type ${event.type}`);
    }
    
    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error('Error processing webhook:', error);
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 });
  }
}
