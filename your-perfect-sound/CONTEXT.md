# Your Perfect Sound

A website that finds a user's "perfect sound": the niche musical genre that best fits their taste. It plays short samples from genres in the Every Noise at Once map, has the user rate them, and narrows toward the closest match.

## Language

**Genre**:
A named musical category from the Every Noise at Once map, from broad (pop) to very niche.
_Avoid_: Style, category, subgenre (unless a genre is specifically narrower than another)

**Sample**:
The full 30-second preview of one existing song, standing in for a genre and treated as representative of the whole genre. It plays only when the user taps play and waits for a Rating when it ends.
_Avoid_: Clip, preview, track

**Rating**:
The user's verdict on a sample, one of love, like, tolerate, dislike, or hate. It counts as evidence about the sample's genre.
_Avoid_: Score, vote, review

**Neighbor**:
A genre that sits close to another genre on the Every Noise map, so it sounds similar.
_Avoid_: Related genre, similar genre

**Perfect Sound**:
The genre that best fits the user's taste, as concluded from their ratings.
_Avoid_: Match, result

**Shortlist**:
The final result: five genres ranked by fit, with one ranked first as the Perfect Sound. Each can expand to show Similar Genres.
_Avoid_: Recommendations, top list

**Cluster**:
A group of Neighbor genres that sit close together and sound alike. The user's taste is read by how many liked or loved genres fall in one Cluster.
_Avoid_: Family, group, region

**Opening Set**:
The first few samples of a session. They come from popular, very different genres, because the search has no information yet. After them the search narrows toward the user's taste.
_Avoid_: Seed genres, starting list

**Practical Genre**:
A genre that is listenable as music and included in the app, as opposed to functional categories like sleep sounds.
_Avoid_: Valid genre, supported genre

**Bridge Genre**:
A genre that sits between two Clusters the user likes and may blend both styles. It is a candidate to be tested like any other genre, not an automatic pick.
_Avoid_: Crossover genre, hybrid, midpoint

**Similar Genres**:
The nearest Neighbors of a Shortlist genre that did not make the Shortlist themselves, shown in a dropdown under it. Language variants of the same style appear here. Genre names are always shown unchanged, country and all.
_Avoid_: Related genres, alternatives

**Pick**:
A genre the user says they already like before listening starts. It counts as a "like" for the search but is not a Sample they heard.
_Avoid_: Favorite, seed

**Diagnostic**:
The mode where the user rates Samples and the app narrows toward their Perfect Sound.
_Avoid_: Quiz, test

**Discovery**:
The mode that shows one completely random Genre at a time. The user passes, or saves it. Nothing the user saved or passed influences which Genre comes next.
_Avoid_: Browse, shuffle, recommendations

**Saved Genre**:
A Genre the user loved in Discovery or saved from their Diagnostic results. Saves live in the browser until an account is connected; no account is required to save.
_Avoid_: Favorite, bookmark

**Go Deeper**:
A follow-up Diagnostic started from one Shortlist genre. It searches only that genre's subgenres and similar genres, carries over the user's earlier ratings, and ends with a top three. It can be repeated on any result.
_Avoid_: Drill down, refine
