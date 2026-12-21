use laravel::container::Registrar;
use notifications::mail::templates::{Catalog, Package};

pub fn register(app: &mut Registrar) {
    let packages: Vec<Package> = include!(concat!(env!("OUT_DIR"), "/mail_packages.rs"));
    for package in &packages {
        if package.register {
            app.views().namespace(package.namespace, package.files);
        }
    }
    app.instance(Catalog::new(packages));
}
