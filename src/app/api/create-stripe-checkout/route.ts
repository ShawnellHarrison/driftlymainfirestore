import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import Stripe from 'stripe';
import { getApps, initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

// Initialize Firebase Admin SDK
// This must only run on the server.
if (getApps().length === 0) {
  // If you have the GOOGLE_APPLICATION_CREDENTIALS env var set,
  // you can initialize without parameters.
  try {
     initializeApp({
        credential: cert(JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS!))
    });
  } catch (e) {
    console.error("Could not initialize Firebase Admin SDK. Make sure GOOGLE_APPLICATION_CREDENTIALS is set.", e);
  }
}

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-06-20',
});

// This is your new backend endpoint
export async function POST(req: NextRequest) {
  const headersList = headers();
  const origin = headersList.get('origin') || 'http://localhost:3000';
  const authorization = headersList.get('authorization');
  
  if (!authorization?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized: No token provided' }, { status: 401 });
  }

  const idToken = authorization.split('Bearer ')[1];

  try {
    // Verify the Firebase ID token
    const decodedToken = await getAuth().verifyIdToken(idToken);
    const uid = decodedToken.uid;

    if (!uid) {
        return NextResponse.json({ error: 'Unauthorized: Invalid token' }, { status: 401 });
    }

    const { origin: clientOrigin } = await req.json();

    // Create a Checkout Session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price: 'price_1PflmCRx6f2B5nCj9TgcF3Gg', // IMPORTANT: Replace with a real Price ID from your Stripe Dashboard
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${clientOrigin}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientOrigin}/cancel`,
      // Pass the Firebase UID to the session so you can associate the Stripe customer with the Firebase user
      metadata: {
        firebaseUID: uid,
      },
       client_reference_id: uid, // Associate the session with the user
    });

    return NextResponse.json({ sessionId: session.id });

  } catch (error: any) {
    console.error('Error creating Stripe session:', error);
    return NextResponse.json({ error: 'Error creating checkout session', details: error.message }, { status: 500 });
  }
}
