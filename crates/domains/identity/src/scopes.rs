use std::fmt;

use serde::{Deserialize, Serialize};

/// What an application may learn about a member. `openid` alone shares only the stable identifier.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Scopes {
    pub profile: bool,
}

impl Scopes {
    pub const SUPPORTED: [&str; 2] = ["openid", "profile"];

    /// Refuses an unknown scope and a request without `openid`.
    pub fn parse(value: &str) -> Option<Self> {
        let names: Vec<_> = value.split_whitespace().collect();
        let accepted = names.contains(&"openid") && names.iter().all(|name| Self::SUPPORTED.contains(name));
        accepted.then(|| Self {
            profile: names.contains(&"profile"),
        })
    }

    pub fn covers(self, requested: Self) -> bool {
        self.union(requested) == self
    }

    pub fn union(self, other: Self) -> Self {
        Self {
            profile: self.profile || other.profile,
        }
    }

    pub fn intersection(self, other: Self) -> Self {
        Self {
            profile: self.profile && other.profile,
        }
    }
}

impl fmt::Display for Scopes {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str("openid")?;
        if self.profile {
            formatter.write_str(" profile")?;
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_known_scopes_with_openid_are_accepted() {
        assert_eq!(Scopes::parse("openid"), Some(Scopes::default()));
        assert_eq!(Scopes::parse("profile openid"), Some(Scopes { profile: true }));
        for refused in ["", "profile", "openid roles", "openid profile offline_access", "OPENID"] {
            assert_eq!(Scopes::parse(refused), None, "{refused}");
        }
    }

    #[test]
    fn a_grant_covers_only_what_the_member_allowed() {
        let (minimal, named) = (Scopes::default(), Scopes { profile: true });
        assert!(named.covers(minimal) && !minimal.covers(named));
        assert_eq!(minimal.union(named), named);
        assert_eq!(minimal.intersection(named), minimal);
        assert_eq!(Scopes::parse(&named.to_string()), Some(named));
    }
}
