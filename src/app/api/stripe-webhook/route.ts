import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import Stripe from 'stripe';
import { getApps, initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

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

      if (!firebaseUID) {
        console.error('❌ No Firebase UID in session metadata');
        break;
      }

      try {
        // Set a custom claim on the user to indicate they are a pro user
        await getAuth().setCustomUserClaims(firebaseUID, { isPro: true });
        console.log(`✅ Custom claim "isPro: true" set for user ${firebaseUID}`);
      } catch (error) {
        console.error(`❌ Error setting custom claim for ${firebaseUID}:`, error);
      }
      break;

    case 'customer.subscription.deleted':
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        try {
            const users = await getAuth().listUsers();
            // This is not efficient for large user bases.
            // A better approach is to store the stripe customerId in your user profile.
            for (const user of users.users) {
                // Find user by stripe customer id if you stored it. For now, we find by email.
                // This is a placeholder. You should have a more reliable way to link stripe customer to firebase user.
                const stripeCustomer = await stripe.customers.retrieve(customerId) as Stripe.Customer;
                if (stripeCustomer.email === user.email) {
                    await getAuth().setCustomUserClaims(user.uid, { isPro: false });
                    console.log(`✅ Custom claim "isPro: false" set for user ${user.uid} after subscription ended.`);
                    break;
                }
            }
        } catch (error) {
            console.error(`❌ Error handling subscription deletion:`, error);
        }
        break;
    
    default:
      console.log(`Unhandled event type ${event.type}`);
  }

  return NextResponse.json({ received: true });
}
