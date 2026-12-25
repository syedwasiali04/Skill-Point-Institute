// Shared shifts and instructor availability for the website and dashboard.
(function(root, factory) {
  const schedule = factory();
  if (typeof module === 'object' && module.exports) module.exports = schedule;
  else root.SkillPointSchedule = schedule;
})(typeof window === 'undefined' ? globalThis : window, function() {
  'use strict';
  const duration = 60;
  const dayNames = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  function minutes(value) {
    if (!/^\d{2}:\d{2}$/.test(value || '')) return null;
    const [h,m] = value.split(':').map(Number);
    return h < 24 && m < 60 ? h * 60 + m : null;
  }
  function clock(value) {
    const n = ((value % 1440) + 1440) % 1440, h = Math.floor(n / 60);
    return (h % 12 || 12) + ':' + String(n % 60).padStart(2,'0') + (h < 12 ? ' AM' : ' PM');
  }
  function label(start) {
    const n = minutes(start);
    return n === null ? 'Shift to be announced' : clock(n) + ' – ' + clock(n + duration);
  }
  const slots = Array.from({length:7}, (_,i) => {
    const start = String(i + 15).padStart(2,'0') + ':00';
    return {id:'shift-' + start.replace(':',''),start,name:label(start),time:label(start)};
  });
  function days(value) {
    const text = Array.isArray(value) ? value.join(', ') : String(value || '');
    if (/\b(daily|every day)\b/i.test(text)) return dayNames.slice();
    if (/\bweekdays?\b/i.test(text)) return dayNames.slice(0,5);
    if (/\bweekends?\b/i.test(text)) return dayNames.slice(5);
    const matches = [...text.matchAll(/\b(mon|tue|wed|thu|fri|sat|sun)(?:day|sday|nesday|rsday|urday)?\b/gi)];
    const found = new Set();
    matches.forEach((match,i) => {
      const index = dayNames.findIndex(d => d.toLowerCase() === match[1].toLowerCase());
      found.add(index);
      if (i) {
        const prior = matches[i-1];
        const between = text.slice(prior.index + prior[0].length,match.index);
        if (/^\s*(?:-|–|—|to|through)\s*$/i.test(between)) {
          let from = dayNames.findIndex(d => d.toLowerCase() === prior[1].toLowerCase());
          while (from !== index) { from = (from + 1) % 7; found.add(from); }
        }
      }
    });
    return found.size ? dayNames.filter((_,i) => found.has(i)) : null;
  }
  function available(person,shift) {
    const start = minutes(shift.start), requiredDays = days(shift.days);
    if (start === null || shift.tba) return false;
    const windows = (person?.availability || []).filter(a => {
      const from = minutes(a.start), until = minutes(a.end);
      return from !== null && until !== null && from <= start && until >= start + duration;
    });
    return requiredDays ? requiredDays.every(day => windows.some(a => days(a.days)?.includes(day))) : windows.length > 0;
  }
  function teacherIds(shift,course) {
    if (Array.isArray(shift.teachers)) return shift.teachers;
    if (shift.teacher) return [shift.teacher];
    if (Array.isArray(course.teachers)) return course.teachers;
    return course.teacher ? [course.teacher] : [];
  }
  function usesPriority(course) {
    return Object.prototype.hasOwnProperty.call(course,'mainInstructor') || Array.isArray(course.substituteInstructors);
  }
  function priority(course) {
    const unique = values => [...new Set(values.filter(Boolean))];
    if (usesPriority(course)) {
      const main = course.mainInstructor || '';
      return {main,substitutes:unique(course.substituteInstructors || []).filter(id => id !== main)};
    }
    const ids = unique([...(Array.isArray(course.teachers) ? course.teachers : course.teacher ? [course.teacher] : []),
      ...(course.shifts || []).flatMap(shift => teacherIds(shift,course))]);
    return {main:ids[0] || '',substitutes:ids.slice(1)};
  }
  function overlap(a,b) {
    const x = minutes(a.start), y = minutes(b.start);
    if (x === null || y === null || a.tba || b.tba || x >= y + duration || y >= x + duration) return false;
    const ad = days(a.days), bd = days(b.days);
    return !ad || !bd || ad.some(day => bd.includes(day));
  }
  function resolveAssignments(data) {
    const people = new Map(data.faculty.map(person => [person.id,person]));
    const entries = data.courses.flatMap(course => (course.shifts || []).map(shift => ({course,shift}))).sort(sortClasses);
    const active = entries.filter(({course}) => course.published !== false);
    const legacy = active.filter(({course}) => !usesPriority(course));
    const ranked = active.filter(({course}) => usesPriority(course)).map(entry => {
      const {main,substitutes} = priority(entry.course);
      return {...entry,candidates:[main,...substitutes].filter(Boolean)};
    });
    const result = new Map(entries.map(({shift}) => [shift,[]]));
    const bookings = [];
    for (const {course,shift} of legacy) {
      const ids = teacherIds(shift,course).filter(id => {
        const person = people.get(id);
        return available(person,shift) && !legacy.some(other => other.course.id !== course.id &&
          teacherIds(other.shift,other.course).includes(id) && available(person,other.shift) && overlap(shift,other.shift));
      });
      result.set(shift,ids);
      ids.forEach(id => bookings.push({id,course,shift}));
    }
    const maxRank = Math.max(0,...ranked.map(entry => entry.candidates.length));
    for (let rank = 0; rank < maxRank; rank++) {
      for (const {course,shift,candidates} of ranked) {
        if (result.get(shift).length) continue;
        const id = candidates[rank];
        if (!id || !available(people.get(id),shift) || bookings.some(b => b.id === id && overlap(shift,b.shift))) continue;
        result.set(shift,[id]);
        bookings.push({id,course,shift});
      }
    }
    return result;
  }
  function status(id,shift,courseId,data,assignments = resolveAssignments(data)) {
    if (!available(data.faculty.find(p => p.id === id),shift)) return {kind:'unavailable'};
    for (const course of data.courses) {
      if (course.id !== courseId && course.shifts.some(s => assignments.get(s)?.includes(id) && overlap(shift,s)))
        return {kind:'booked',course:course.name};
    }
    return {kind:'available'};
  }
  function confirmedTeachers(shift,course,data,assignments = resolveAssignments(data)) {
    if (assignments.has(shift)) return assignments.get(shift);
    return teacherIds(shift,course).filter(id => status(id,shift,course.id,data,assignments).kind === 'available');
  }
  function sortClasses(a,b) {
    return (minutes(a.shift.start) ?? Infinity) - (minutes(b.shift.start) ?? Infinity) ||
      a.course.name.localeCompare(b.course.name,undefined,{sensitivity:'base',numeric:true});
  }
  function sortCourses(a,b) {
    return a.name.localeCompare(b.name,undefined,{sensitivity:'base',numeric:true});
  }
  return {duration,slots,minutes,label,days,available,teacherIds,usesPriority,priority,overlap,resolveAssignments,status,confirmedTeachers,sortClasses,sortCourses};
});