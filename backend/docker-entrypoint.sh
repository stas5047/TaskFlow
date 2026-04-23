#!/bin/sh
set -e

echo "Running database migrations..."
npm run migration:run
echo "Running seed data..."
npm run seed
echo "Starting development server..."
exec npm run start:dev
