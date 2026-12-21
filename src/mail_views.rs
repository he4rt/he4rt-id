use better_mail::templates::{Catalog, Package};
use laravel::container::Registrar;

pub fn register(app: &mut Registrar) {
    let packages: Vec<Package> = include!(concat!(env!("OUT_DIR"), "/mail_packages.rs"));
    for package in &packages {
        if package.register {
            app.views().namespace(package.namespace, package.files);
        }
    }
    app.instance(Catalog::new(packages));
}
