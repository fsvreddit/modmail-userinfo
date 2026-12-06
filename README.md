When a user sends a modmail to a subreddit, this app replies to the modmail (visible to mods only) with a summary about the user including:

* Account age
* Account karma (sitewide and subreddit-specific)
* User flair
* If the user is flagged as NSFW
* Recent comment summary (subreddit name and comment count) in other subreddits
* The number of posts and/or comments made in your subreddit in a configurable timeframe
* Recently removed comments in the current subreddit
* Recent subreddit posts
* Toolbox usernotes or Reddit native mod notes
* The user's top posts by karma anywhere on Reddit
* The user's most recent mod log entries

Any combination of the above options can be configured. If any of them return data, then a summary will be generated.

**Potential use cases:**

* If a user deletes their account, you can still find details about past interactions in modmail
* Quickly get context about a user's recent removed comments and subreddit posts, saving time looking through their history
* Check for possible brigading or other negative interactions via recent interactions in other subreddits

![Example modmail output](https://raw.githubusercontent.com/fsvreddit/modmail-userinfo/main/doc_images/examplesummary.png)

Summaries can also be triggered manually by making a private mod note with the text `!usersummary` in them. This is useful in case you want to re-trigger a summary after a period of time (thanks u/Forgotten_Dog1954 for the idea)

## Limitations

If a user is shadowbanned, no useful information can be shown about the user. However, the app can tell you that the user is shadowbanned (not obvious on mobile modmail).

## Source Code and Licence

This app is open source. [You can find the code on GitHub here](https://github.com/fsvreddit/modmail-userinfo).

## Version History

For earlier versions, please see the [full changelog](https://github.com/fsvreddit/modmail-userinfo/blob/main/changelog.md).

### v1.9.1

* Fixed an issue that prevented settings from saving. Thanks to DTC-apps on GitHub for their [bug fix](https://github.com/fsvreddit/modmail-userinfo/pull/36).
