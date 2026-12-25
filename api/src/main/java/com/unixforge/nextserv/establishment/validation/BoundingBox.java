package com.unixforge.nextserv.establishment.validation;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** Área do mapa na ordem minLng, minLat, maxLng, maxLat. */
@Target(ElementType.PARAMETER)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = BoundingBox.Validator.class)
public @interface BoundingBox {

    String message();

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<BoundingBox, double[]> {

        // NaN falha em qualquer comparação, então também é recusado
        @Override
        public boolean isValid(double[] box, ConstraintValidatorContext context) {
            return box.length == 4
                    && box[0] >= -180 && box[0] <= box[2] && box[2] <= 180
                    && box[1] >= -90 && box[1] <= box[3] && box[3] <= 90;
        }

    }

}
