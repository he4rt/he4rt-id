use accounts::UserPolicy;
use feature_flags::ChangeFlag;

#[laravel::query]
pub struct ListFlags {
    pub target: Option<String>,
}

#[laravel::input]
#[validate(authorize(UserPolicy::access_admin))]
pub struct StoreFlagChange {
    #[validate(required, max_length(255))]
    name: String,
    pub user_id: Option<u64>,
    #[validate(required, max_length(32))]
    operation: String,
    #[validate(max_length(4096))]
    value: Option<String>,
}

impl From<StoreFlagChange> for ChangeFlag {
    fn from(input: StoreFlagChange) -> Self {
        Self {
            name: input.name,
            user_id: input.user_id,
            operation: input.operation,
            value: input.value,
        }
    }
}
