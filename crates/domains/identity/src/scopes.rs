use std::fmt;

use serde::{Deserialize, Serialize};

/// What an application may learn about a member. `openid` alone shares only the stable identifier.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Scopes {
    pub profile: bool,
    #[serde(default)]
    pub email: bool,
}

impl Scopes {
    pub const SUPPORTED: [&str; 3] = ["openid", "profile", "email"];

    /// Refuses an unknown scope and a request without `openid`.
    pub fn parse(value: &str) -> Option<Self> {
        let names: Vec<_> = value.split_whitespace().collect();
        let accepted = names.contains(&"openid") && names.iter().all(|name| Self::SUPPORTED.contains(name));
        accepted.then(|| Self {
            profile: names.contains(&"profile"),
            email: names.contains(&"email"),
        })
    }

    pub fn covers(self, requested: Self) -> bool {
        self.union(requested) == self
    }

    pub fn union(self, other: Self) -> Self {
        Self {
            profile: self.profile || other.profile,
            email: self.email || other.email,
        }
    }

    pub fn intersection(self, other: Self) -> Self {
        Self {
            profile: self.profile && other.profile,
            email: self.email && other.email,
        }
    }
}

impl fmt::Display for Scopes {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str("openid")?;
        if self.profile {
            formatter.write_str(" profile")?;
        }
        if self.email {
            formatter.write_str(" email")?;
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const NAME: Scopes = Scopes {
        profile: true,
        email: false,
    };
    const ADDRESS: Scopes = Scopes {
        profile: false,
        email: true,
    };

    #[test]
    fn only_known_scopes_with_openid_are_accepted() {
        assert_eq!(Scopes::parse("openid"), Some(Scopes::default()));
        assert_eq!(Scopes::parse("profile openid"), Some(NAME));
        assert_eq!(Scopes::parse("openid email"), Some(ADDRESS));
        for refused in [
            "",
            "profile",
            "email",
            "openid roles",
            "openid offline_access",
            "OPENID",
        ] {
            assert_eq!(Scopes::parse(refused), None, "{refused}");
        }
    }

    #[test]
    fn a_grant_covers_only_what_the_member_allowed() {
        let (minimal, both) = (Scopes::default(), NAME.union(ADDRESS));
        assert!(both.covers(NAME) && both.covers(ADDRESS) && NAME.covers(minimal));
        assert!(!NAME.covers(ADDRESS) && !ADDRESS.covers(both) && !minimal.covers(NAME));
        assert_eq!(both.intersection(NAME), NAME);
        assert_eq!(NAME.intersection(ADDRESS), minimal);
        assert_eq!(both.to_string(), "openid profile email");
        assert_eq!(Scopes::parse(&both.to_string()), Some(both));
    }
}
