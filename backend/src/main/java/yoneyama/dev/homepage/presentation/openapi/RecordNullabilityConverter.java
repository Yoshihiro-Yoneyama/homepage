package yoneyama.dev.homepage.presentation.openapi;

import io.swagger.v3.core.converter.AnnotatedType;
import io.swagger.v3.core.converter.ModelConverter;
import io.swagger.v3.core.converter.ModelConverterContext;
import io.swagger.v3.core.util.Json;
import io.swagger.v3.oas.models.media.Schema;
import jakarta.validation.constraints.NotNull;
import java.lang.reflect.RecordComponent;
import java.util.Arrays;
import java.util.Iterator;
import java.util.Map;
import java.util.Optional;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

@Component
class RecordNullabilityConverter implements ModelConverter {

  private static final String SCHEMA_REF_PREFIX = "#/components/schemas/";
  private static final String NULL_TYPE = "null";

  @Override
  public @Nullable Schema<?> resolve(
      AnnotatedType type, ModelConverterContext context, Iterator<ModelConverter> chain) {
    if (!chain.hasNext()) {
      return null;
    }
    Schema<?> resolved = chain.next().resolve(type, context, chain);
    Class<?> rawClass = Json.mapper().constructType(type.getType()).getRawClass();
    if (resolved != null && rawClass.isRecord()) {
      definitionOf(resolved, context)
          .ifPresent(definition -> applyNullability(rawClass, definition));
    }
    return resolved;
  }

  private static Optional<Schema<?>> definitionOf(
      Schema<?> resolved, ModelConverterContext context) {
    String ref = resolved.get$ref();
    if (ref == null) {
      return Optional.of(resolved);
    }
    return Optional.ofNullable(
        context.getDefinedModels().get(ref.substring(SCHEMA_REF_PREFIX.length())));
  }

  @SuppressWarnings("rawtypes")
  private static void applyNullability(Class<?> recordClass, Schema<?> definition) {
    Map<String, Schema> properties = definition.getProperties();
    if (properties == null) {
      return;
    }
    RecordComponent[] components = recordClass.getRecordComponents();
    definition.setRequired(
        Arrays.stream(components)
            .map(RecordComponent::getName)
            .filter(properties::containsKey)
            .toList());
    Arrays.stream(components)
        .filter(RecordNullabilityConverter::acceptsNull)
        .map(component -> properties.get(component.getName()))
        .filter(property -> property != null && property.get$ref() == null)
        .forEach(property -> property.addType(NULL_TYPE));
  }

  private static boolean acceptsNull(RecordComponent component) {
    boolean nullable = component.getAnnotatedType().isAnnotationPresent(Nullable.class);
    boolean requiredByValidation =
        component.getAccessor().isAnnotationPresent(NotNull.class)
            || component.getAnnotatedType().isAnnotationPresent(NotNull.class);
    return nullable && !requiredByValidation;
  }
}
