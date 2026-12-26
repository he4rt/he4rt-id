#[laravel::query]
pub struct ShowProgram {
    pub notice: Option<String>,
}

// Members sign in to the product, not to the panel. The handlers check the product's own session.
#[laravel::input]
#[validate(anyone)]
pub struct UpdateRole {}

#[laravel::input]
#[validate(anyone)]
pub struct UpdateSelection {}
