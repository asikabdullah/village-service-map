# Admin guide

Open `/admin`. There is one login: yours. Nobody can register. Changes appear on the public site within 5 minutes.

## Every day: নতুন জমা

Everything the public sends waits here. Nothing is shown before you approve it.

1. Read it. Call the number if it matters: a hospital, a donor, a notice about money.
2. Press **দেখে প্রকাশ করুন**, correct the spelling and area, then **সেভ করুন**.
3. Press **বাতিল** for spam.

- **রক্তদাতা:** call and confirm the person agreed before you publish.
- **সরানোর আবেদন:** find the entry in its tab and delete or hide it, then press **কাজ শেষ**. That button only closes the request; it does not delete anything.

## First week: verify Feni Sadar

The starting data is open data and nobody has phoned these places yet. Every such entry says so on its page. Go to **সেবা ও ব্যবসা**, tick **শুধু যাচাই বাকি**, and work through it in this order: hospitals, police, pharmacies, banks.

Open an entry, call the number, fix what is wrong, press **আজ যাচাই করেছি**, save. It then shows "যাচাই করা".

These need the most attention:

- Union parishad offices (except Motobi), the four post offices and the agriculture office have only a rough position, so no directions are shown. Add the real latitude and longitude and untick **অবস্থান আনুমানিক**.
- Phone numbers for most schools and government offices were left out on purpose, because the open data had numbers from unofficial pages.

## Villages

**গ্রাম** > **নতুন যোগ**: Bangla name, English name, union. The English name becomes the page link and cannot change later.

127 villages are already in, from the union websites. Three things to know:

- **Chonua (ছনুয়া) has none.** Its official page repeats Motobi's villages and population, and its second list has completely different names. Ask the union parishad for the right list.
- Some lists are old (2012 to 2014), and they may miss a village or include a para. Check them with someone local.
- The English spellings were written for this site, not taken from the government. Villages have no exact position yet, so distances on a village page are measured from the union.

For many at once, make a CSV file and use **ব্যাকআপ** > **গ্রামের CSV দিন**:

```csv
name_bn,name_en,area_path
আপনার গ্রাম,Your Village,feni/feni-sadar/sarishadi
```

`area_path` is the part of the union's page link after your site address.

## A new upazila

1. **OSM থেকে আনুন**: choose the upazila, tick the places you recognise, publish. Places from a neighbouring upazila can appear, so look before ticking.
2. Add the rest by hand or by CSV (`category,name_bn,name_en,phone,address_bn,lat,lon,area_path`).

Category codes: `hospital pharmacy school agriculture union_parishad police bank post market transport office business`.

## Safety

- Use a password you use nowhere else, and turn on two-step login for Cloudflare and GitHub.
- After about 20 login attempts in a day from one connection, login stops until the next day (6 am). Changing the password does not reset this. Use another connection if you are locked out.
- Log out on shared phones.
