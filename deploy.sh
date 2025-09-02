#!/bin/bash
# Exit immediately if a command exits with a non-zero status.
set -e

echo "Starting deployment process..."

# 1. Install dependencies required for the seeding script
echo "Installing Node.js dependencies..."
npm install

# 2. Seed the database
# IMPORTANT: Ensure these environment variables are set in your deployment environment.
# DO NOT hardcode secrets in this file.
if [ -z "$ADMIN_EMAIL" ] || [ -z "$ADMIN_INITIAL_PASSWORD" ]; then
  echo "Error: ADMIN_EMAIL and ADMIN_INITIAL_PASSWORD environment variables must be set."
  exit 1
fi

echo "Seeding the production database..."
ADMIN_EMAIL=$ADMIN_EMAIL ADMIN_INITIAL_PASSWORD=$ADMIN_INITIAL_PASSWORD node db/seed.js

# 3. Deploy to your hosting provider
# Replace this with the actual command for your provider (e.g., Vercel, Netlify, Cloudflare Pages).
# This example assumes all necessary static files (HTML, JS, CSS, and main.db) are in the root or a 'public'/'dist' directory.
echo "Deploying to production..."
# Example for Vercel:
# vercel deploy --prod --token=$VERCEL_TOKEN

# Example for Netlify:
# npx netlify deploy --prod --auth $NETLIFY_AUTH_TOKEN --dir .

echo "Deployment script finished successfully."
