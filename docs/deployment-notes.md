# Deployment Notes

## Common environment variables

- `NODE_ENV=production`
- `PORT`
- `MONGODB_URI`
- `JWT_ACCESS_SECRET`
- `JWT_ACCESS_EXPIRES_IN`
- `JWT_ISSUER`
- `BCRYPT_SALT_ROUNDS`
- `CORS_ORIGIN`
- `INTERNAL_API_KEY`
- `LOG_LEVEL`

## Render

1. Create a Web Service from the repository.
2. Build command: `npm install && npm run build`
3. Start command: `npm start`
4. Attach a managed MongoDB instance or external MongoDB Atlas URI.
5. Set all required environment variables in the dashboard.

## Railway

1. Create a new project and link the repository.
2. Provision MongoDB or use MongoDB Atlas.
3. Use:
   - Build: `npm run build`
   - Start: `npm start`
4. Add environment variables in Railway service settings.

## VPS

1. Install Node.js 20+, MongoDB, and Nginx.
2. Clone the repository and create `.env`.
3. Run:
   - `npm install`
   - `npm run build`
   - `npm start`
4. Use PM2 or systemd to keep the process alive.
5. Put Nginx in front of the app for TLS and reverse proxying.

## Production checklist

- Use a strong `JWT_ACCESS_SECRET`
- Use managed MongoDB backups
- Restrict `CORS_ORIGIN`
- Turn `LOG_LEVEL` to `info` or `warn`
- Enable HTTPS
- Monitor process restarts and memory usage
