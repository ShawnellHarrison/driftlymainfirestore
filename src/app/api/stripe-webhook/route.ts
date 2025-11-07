import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import Stripe from 'stripe';
import { getApps, initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

// Initialize Firebase Admin SDK
if (getApps().length === 0) {
  try {
     initializeApp({
        credential: cert(JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS!))
    });
  } catch (e) {
    console.error("Could not initialize Firebase Admin SDK.", e);
  }
}

const db = getFirestore();

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
});

const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = headers().get('stripe-signature')!;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, stripeWebhookSecret);
  } catch (err: any) {
    console.error(`❌ Error message: ${err.message}`);
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  // Handle the event
  switch (event.type) {
    case 'checkout.session.completed':
      const session = event.data.object as Stripe.Checkout.Session;
      
      const firebaseUID = session.client_reference_id;
      const stripeCustomerId = session.customer;

      if (!firebaseUID || !stripeCustomerId) {
        console.error('❌ No Firebase UID or Stripe Customer ID in session');
        break;
      }

      try {
        // Set custom claim
        await getAuth().setCustomUserClaims(firebaseUID, { isPro: true });
        console.log(`✅ Custom claim "isPro: true" set for user ${firebaseUID}`);

        // Store stripe customer ID in user's firestore doc
        await db.collection('users').doc(firebaseUID).set({
            stripeCustomerId: stripeCustomerId
        }, { merge: true });
        console.log(`✅ Stripe customer ID stored for user ${firebaseUID}`);

      } catch (error) {
        console.error(`❌ Error setting custom claim or storing customer ID for ${firebaseUID}:`, error);
      }
      break;

    case 'customer.subscription.deleted':
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        try {
            // Find user by stripe customer id
            const usersQuery = db.collection('users').where('stripeCustomerId', '==', customerId).limit(1);
            const userSnapshot = await usersQuery.get();

            if (userSnapshot.empty) {
                console.error(`❌ Could not find user with Stripe customer ID: ${customerId}`);
                break;
            }
            
            const userDoc = userSnapshot.docs[0];
            const uid = userDoc.id;
            
            await getAuth().setCustomUserClaims(uid, { isPro: false });
            console.log(`✅ Custom claim "isPro: false" set for user ${uid} after subscription ended.`);

        } catch (error) {
            console.error(`❌ Error handling subscription deletion for customer ${customerId}:`, error);
        }
        break;
    
    default:
      // console.log(`Unhandled event type ${event.type}`);
  }

  return NextResponse.json({ received: true });
}
