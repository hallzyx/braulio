# Braulio

Free web app that helps parents who don't know braille make braille stories at home for their blind child.
Built for the AWS "Amplify Your Ideas" hackathon.

## Status

- Landing page, in Spanish and English.
- Story creation by voice or text, behind an invite code.
- Braille template, kit calculator, letter practice and reading guide: not built yet.

## Language

The interface is bilingual. Stories follow the same language; previews and braille will too.

A saved choice wins. Otherwise the page is in Spanish when the browser's first language is Spanish, and in English for any other language.

## Run locally

Requires Node.js 22.12 or later.

```bash
npm install
npm run dev
```

## Configuration

Set these as secrets in Amplify, or in `.env.local` for local work. Never commit them.

| Variable | Use |
|---|---|
| `OPENROUTER_API_KEY` | Speech to text and story writing. Give the key a spending limit. |
| `BRAULIO_INVITE_CODE` | Code required to use voice and story creation. Use 10 characters or more. |
| `OPENROUTER_TEXT_MODEL` | Optional. Defaults to `google/gemini-3.1-flash-lite`. |
| `OPENROUTER_STT_MODEL` | Optional. Defaults to `cohere/transcribe-2-nano`. |
