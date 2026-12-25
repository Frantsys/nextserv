package com.unixforge.nextserv;

import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import org.junit.jupiter.api.Test;

import static com.tngtech.archunit.library.Architectures.layeredArchitecture;

/** As classes das camadas são públicas entre pacotes, então o compilador não impede um controller de usar um repository. */
class LayeredArchitectureTests {

    private static final JavaClasses CLASSES = new ClassFileImporter()
            .withImportOption(new ImportOption.DoNotIncludeTests())
            .importPackagesOf(NextservApplication.class);

    @Test
    void eachLayerOnlyUsesTheOnesBelow() {
        layeredArchitecture().consideringOnlyDependenciesInLayers()
                .layer("controller").definedBy("..nextserv.*.controller..")
                .layer("service").definedBy("..nextserv.*.service..")
                .layer("repository").definedBy("..nextserv.*.repository..")
                .layer("dto").definedBy("..nextserv.*.dto..")
                .layer("model").definedBy("..nextserv.*.model..")
                .whereLayer("controller").mayNotBeAccessedByAnyLayer()
                .whereLayer("service").mayOnlyBeAccessedByLayers("controller")
                .whereLayer("repository").mayOnlyBeAccessedByLayers("service")
                .whereLayer("dto").mayOnlyBeAccessedByLayers("controller", "service")
                .whereLayer("model").mayOnlyBeAccessedByLayers("service", "repository", "dto")
                .check(CLASSES);
    }

}
