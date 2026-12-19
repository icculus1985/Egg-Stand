UPDATE auth.users
SET encrypted_password = crypt('PhishisGod1983!', gen_salt('bf'))
WHERE email = 'icculus1985@gmail.com';