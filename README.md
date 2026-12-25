# daynest

a little home for every part of you.

react + vite + typescript, with supabase for sign-in, database and photos.

## 1. supabase

1. create a project at supabase.com.
2. open sql editor, paste all of `supabase-setup.sql`, and run it once.
3. copy the project url and the publishable (or anon) key. never use the secret or service_role key here.

## 2. run it on your computer (optional)

copy `.env.example` to `.env`, fill in the two values, then:

    npm install
    npm run dev

## 3. put it online

1. push this folder to a new github repository.
2. import it in vercel (framework: vite) and add the two values from `.env.example` as environment variables.
3. deploy, and note your site address.

## 4. tell supabase your address

under authentication, url configuration:

- site url: your site address
- redirect urls: your site address followed by `/**`

keep email confirmation switched on.

## 5. google sign-in

1. in google cloud console, create an oauth client (web application).
2. add the callback url shown on supabase's google provider page as an authorised redirect uri.
3. paste the client id and secret into supabase's google provider and enable it.

## before inviting other people

supabase's built-in email sender is only for trying things out. add your own smtp provider under authentication settings so confirmation and reset emails reach everyone.
