# Signalist

A [stock market analysis app](https://signalist.seancurrlin.com/) for tracking markets, researching stocks, and managing a personal watchlist. Built with Next.js, Tailwind CSS, TypeScript, MongoDB, Better Auth, TradingView widgets, and the Finnhub API.

![Signalist globe with glowing arcs connecting stock exchanges around the world](public/assets/images/market-globe.jpg)

## Features

- Email/password authentication with guest access
- Guest access expires after 1 hour; signed-in sessions expire after 12 hours
- Personalized stock watchlists backed by MongoDB
- Search 13,000+ stocks and ETFs on the major US exchanges, plus foreign companies' ADRs. Other over-the-counter stocks, preferred shares, and warrants are left out to keep results relevant. Listings come from Finnhub and refresh daily.
- Market overview, heatmap, quotes, news, charts, technical analysis, company profile, and financials powered by TradingView
- Responsive dashboard and stock detail pages

## Local Development

```bash
nvm use
npm install
npm run dev
```

Run `npm test` to check watchlist news formatting without connecting to MongoDB.

## Deployment Notes

Required runtime variables:

- `MONGODB_URI` - MongoDB connection string
- `BETTER_AUTH_SECRET` - Better Auth secret
- `BETTER_AUTH_URL` - public URL of the deployed app
- `FINNHUB_BASE_URL` - Finnhub API base URL, usually `https://finnhub.io/api/v1`
- `FINNHUB_API_KEY` - server-side Finnhub API key

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- MongoDB and Mongoose
- Better Auth
- TradingView
- Finnhub API