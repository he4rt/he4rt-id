use laravel::head::{Head, OgImage, TwitterCard};

/// Metadata of the ID's public pages. A shared link shows this text and the He4rt ID card.
pub fn public(description: &str) -> Head {
    Head::new()
        .description(description)
        .canonical()
        .twitter_card(TwitterCard::SummaryLargeImage)
        .og_image(
            OgImage::new("/social.png")
                .alt("Cartão do He4rt ID: uma conta, toda a He4rt.")
                .size(1200, 630),
        )
}
