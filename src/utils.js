function setNested(obj, path, value) {
  let current = obj;
  for (let i = 0; i < path.length - 1; i++) {
    const key = path[i];
    if (!(key in current) || typeof current[key] !== 'object' || current[key] === null) {
      current[key] = {};
    }
    current = current[key];
  }
  current[path[path.length - 1]] = value;
  return obj;
}


function getNested(obj, path) {
  let current = obj;
  for (const key of path) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    current = current[key];
  }
  return current;
}


function parseEmptyToNull(value) {
  if (value === '' || value === undefined) {
    return null;
  }
  return value;
}


function getAgeBucket(age) {
  if (age < 20) return 'lt20';
  if (age >= 20 && age <= 40) return '20to40';
  if (age > 40 && age <= 60) return '40to60';
  return 'gt60';
}


function formatAgeDistribution(counts) {
  const total = counts.lt20 + counts['20to40'] + counts['40to60'] + counts.gt60;
  if (total === 0) {
    return {
      '< 20': 0,
      '20 to 40': 0,
      '40 to 60': 0,
      '> 60': 0
    };
  }

  return {
    '< 20': Math.round((counts.lt20 / total) * 100),
    '20 to 40': Math.round((counts['20to40'] / total) * 100),
    '40 to 60': Math.round((counts['40to60'] / total) * 100),
    '> 60': Math.round((counts.gt60 / total) * 100)
  };
}

module.exports = {
  setNested,
  getNested,
  parseEmptyToNull,
  getAgeBucket,
  formatAgeDistribution
};

