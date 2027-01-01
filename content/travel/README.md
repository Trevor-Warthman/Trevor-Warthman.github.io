# Writing a trip

One trip is one note. Write it in Obsidian, then run `npm run trip -- "path/to/the note.md"`. That checks it, copies the public parts here and shrinks the photos. The site makes the pages, map, timeline and lists from it.

```markdown
---
title: A week in Iceland
place: Iceland
start: 2025-06-01
end: 2025-06-07
line: One sentence for the top of the page.
cover: "![[waterfall.jpg]]"
---

# Day 1: Name of the day
Up 4:30 AM, bed 9 PM, slept at Name of hotel
A few words about the day, if you want.

## 8 AM to 1 PM South coast
One sentence about this part of the day.

- 9 AM Walked behind a waterfall | hike | #2 | @ Big waterfall
  - One sentence a friend would want.
  - The longer story, as many lines as you like.
  - ![[behind.jpg|What's in the photo]]
- Soup | lunch | dish: Lamb soup | $15 | @ Harbor café

# Places

## South coast (63.5, -19.5)
- Big waterfall (63.61, -19.98)
- Harbor café (63.42, -19.00)
- Name of hotel (63.53, -19.51)
```

- **`#` is a day, `##` is a part of a day, `-` is one thing** you did, saw or ate. What's indented under it is its words and photos.
- **After the name, in any order, split by `|`:**
  - What it is, one word. The word decides where it shows:
    - Places: `stay`, `town` (a walk around one). Towns and areas come from the Places list by themselves.
    - Food: `breakfast` `lunch` `dinner` `snack` `drinks` `food` (when the meal isn't known)
    - Outdoors: `hike` `beach` `water` `wildlife`
    - Sights: `view` `landmark` `museum` `garden` `drive`, or `sight` when none of those fit
    - Fun: `show` (music too) `event` `game` `shop`
    - `travel` is a flight or a long haul, and shows only in the trip
  - `@ Place`, a name from the Places list
  - `#2`, its rank in the whole trip. Use each number once.
  - `$15`, `dish: Lamb soup`, `[Menu](https://...)`
- **Places:** `##` is an area, `-` is one exact spot. In Google Maps, press and hold a spot, then copy the two numbers. Add `| rough` if you're guessing. An area in another state or country than the trip says so: `## Big Bend, Texas (29.25, -103.25)`.
- **Times are optional.** Leave out what you don't remember. `Until 7 AM Sunrise` works too. When you know only the part of the day, say `| when: morning` after a stop, or after a `##` part for all its stops: `early morning`, `morning`, `midday`, `after lunch`, `afternoon`, `evening` or `night`. The timeline shows that word. With neither, a stop just shows in its order.

## The post itself
`article.md` beside the note is what people read from start to finish. With one, the trip's page is an article: its opening, then each day's paragraphs with that day's stops in a small list under them, then the last part. To change the words, change that file.

```
The opening: a few paragraphs before the first day.

## What we booked ahead {#booked}
### March 2, two months ahead
- [Boat to the ice caves](#ice-caves): Booked on their site, $240 for two. [Day 3](#day-3).

## Day 1: Land and settle in
We drove out to [the black sand beach](#black-sand) before dark.

```

- `(#black-sand)` is the link name of a thing, a place, a part of a day or a page. It opens on the map and the timeline, and both lead back to those words. A wrong one stops the build and says which.
- A heading before the first day is what was booked. Its lines start with a link to the thing, and a button at the top of the page jumps there. A heading after the last day closes the post.
- A photo on a thing shows right after the paragraph that links to it. A photo on a day shows after the day's first paragraph.

## Bookings and stays
`bookings.json` beside the note, optional. It ties those lines to the things they were for, so each thing links back to how it was booked, and it fills the Stays page.
- `bookings`: `id`, `name`, `items` (link names of things), `days`, `booked: {date}`, `how`, `paid: {usd, for}`, or `posted: [{what, usd}]` when what you paid isn't known.
- `stays`: `id` (the check in's link name), `checkIn`, `checkOut`, `line`, `has`, `from` (what you did from there), `fees`, `link`.
- `favorites`: link names of the best things. Only used until the ranks are final.
- `private` on anything stays out: `npm run trip` copies only the fields a page uses.

## Photos
Put them in `photos/` beside the note, and `![[name.jpg|a few words]]` under the thing or the day. A `name-small.jpg` beside one is what phones load. `npm run trip` leaves out where and when a photo was taken and with which phone, and the build stops if one still says so.

## Keeping things back
- `| maybe` and `| gap` stay out of the site. So does a line that starts with `? `, which is a question to yourself.
- `| booked`, `| planned` and `| noted` (the last plan in your notes) show on the site like anything else. Only the draft view says which is which.
- `plans: shown` at the top puts "plan only" on everything marked `| planned`, for a trip that's still mostly the plan.
- `ranks: final` at the top shows the ranks (`#1`, `#2`) on the site. Without it they stay out.
- `%% anything between these %%` stays private. So does any `#` heading that isn't a day, Pages or Places.
- This repo is public. Put trips here with `npm run trip`, never by copying the note, so private parts stay out.

## A part of the trip with its own page
```markdown
# Pages

## The south coast in a day
One sentence about it.
parts: South coast
- Parking: The lots were full by nine. | [Park info](https://...)
```
`parts` are names of `##` parts of a day. Each `-` is a tip.

## Links to one thing
Every thing gets a link from its name, like `/travel/iceland#walked-behind-a-waterfall`. To keep a link when you change the name, end the line with ` ^walked-behind-a-waterfall`.

## Lines on the map
Optional: `routes.json` beside the note, `{"ring-road": [[lng, lat], ...]}`, and `| route: ring-road` on a `##` line.
