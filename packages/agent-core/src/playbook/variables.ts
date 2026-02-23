/**
 * Resolve template variables like {{contact.email}}, {{step_1.result.name}}, etc.
 */
export function resolveVariables(
  template: unknown,
  context: Record<string, unknown>,
): unknown {
  if (typeof template === 'string') {
    return resolveStringTemplate(template, context);
  }
  if (Array.isArray(template)) {
    return template.map((item) => resolveVariables(item, context));
  }
  if (template !== null && typeof template === 'object') {
    const resolved: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(template)) {
      resolved[key] = resolveVariables(value, context);
    }
    return resolved;
  }
  return template;
}

function resolveStringTemplate(
  template: string,
  context: Record<string, unknown>,
): string {
  return template.replace(/\{\{([^}]+)\}\}/g, (_match, path: string) => {
    const value = getNestedValue(context, path.trim());
    if (value === undefined) return _match; // leave unresolved
    return String(value);
  });
}

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split('.');
  let current: unknown = obj;

  for (const part of parts) {
    if (current === null || current === undefined) return undefined;
    if (typeof current === 'object') {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }

  return current;
}

/**
 * Evaluate a simple condition expression.
 * Supports: >, <, >=, <=, ==, !=, and boolean checks.
 */
export function evaluateCondition(
  expression: string,
  context: Record<string, unknown>,
): boolean {
  const resolved = resolveStringTemplate(expression, context);

  // Simple comparison: "value1 op value2"
  const match = resolved.match(/^(.+?)\s*(>=|<=|!=|==|>|<)\s*(.+)$/);
  if (match) {
    const [, left, op, right] = match;
    const leftVal = parseConditionValue(left.trim());
    const rightVal = parseConditionValue(right.trim());

    switch (op) {
      case '>': return leftVal > rightVal;
      case '<': return leftVal < rightVal;
      case '>=': return leftVal >= rightVal;
      case '<=': return leftVal <= rightVal;
      case '==': return leftVal === rightVal;
      case '!=': return leftVal !== rightVal;
    }
  }

  // Boolean-like: "true", "false", truthy number
  const val = resolved.trim().toLowerCase();
  if (val === 'false' || val === '0' || val === '' || val === 'null' || val === 'undefined') {
    return false;
  }
  return true;
}

function parseConditionValue(val: string): number | string {
  const num = Number(val);
  if (!isNaN(num)) return num;
  // Strip quotes
  if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
    return val.slice(1, -1);
  }
  return val;
}
