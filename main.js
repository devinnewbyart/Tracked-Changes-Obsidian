/* Tracked Changes — bundled with esbuild. Source is included in the source archive. */
/**
 * Bundled dependency: Diff Match and Patch
 * Copyright 2018 The diff-match-patch Authors.
 * https://github.com/google/diff-match-patch
 * Licensed under the Apache License, Version 2.0.
 * See THIRD_PARTY_NOTICES.md for the full license text.
 */
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// node_modules/diff-match-patch/index.js
var require_diff_match_patch = __commonJS({
  "node_modules/diff-match-patch/index.js"(exports, module2) {
    var diff_match_patch = function() {
      this.Diff_Timeout = 1;
      this.Diff_EditCost = 4;
      this.Match_Threshold = 0.5;
      this.Match_Distance = 1e3;
      this.Patch_DeleteThreshold = 0.5;
      this.Patch_Margin = 4;
      this.Match_MaxBits = 32;
    };
    var DIFF_DELETE = -1;
    var DIFF_INSERT = 1;
    var DIFF_EQUAL = 0;
    diff_match_patch.Diff = function(op, text) {
      return [op, text];
    };
    diff_match_patch.prototype.diff_main = function(text1, text2, opt_checklines, opt_deadline) {
      if (typeof opt_deadline == "undefined") {
        if (this.Diff_Timeout <= 0) {
          opt_deadline = Number.MAX_VALUE;
        } else {
          opt_deadline = (/* @__PURE__ */ new Date()).getTime() + this.Diff_Timeout * 1e3;
        }
      }
      var deadline = opt_deadline;
      if (text1 == null || text2 == null) {
        throw new Error("Null input. (diff_main)");
      }
      if (text1 == text2) {
        if (text1) {
          return [new diff_match_patch.Diff(DIFF_EQUAL, text1)];
        }
        return [];
      }
      if (typeof opt_checklines == "undefined") {
        opt_checklines = true;
      }
      var checklines = opt_checklines;
      var commonlength = this.diff_commonPrefix(text1, text2);
      var commonprefix = text1.substring(0, commonlength);
      text1 = text1.substring(commonlength);
      text2 = text2.substring(commonlength);
      commonlength = this.diff_commonSuffix(text1, text2);
      var commonsuffix = text1.substring(text1.length - commonlength);
      text1 = text1.substring(0, text1.length - commonlength);
      text2 = text2.substring(0, text2.length - commonlength);
      var diffs = this.diff_compute_(text1, text2, checklines, deadline);
      if (commonprefix) {
        diffs.unshift(new diff_match_patch.Diff(DIFF_EQUAL, commonprefix));
      }
      if (commonsuffix) {
        diffs.push(new diff_match_patch.Diff(DIFF_EQUAL, commonsuffix));
      }
      this.diff_cleanupMerge(diffs);
      return diffs;
    };
    diff_match_patch.prototype.diff_compute_ = function(text1, text2, checklines, deadline) {
      var diffs;
      if (!text1) {
        return [new diff_match_patch.Diff(DIFF_INSERT, text2)];
      }
      if (!text2) {
        return [new diff_match_patch.Diff(DIFF_DELETE, text1)];
      }
      var longtext = text1.length > text2.length ? text1 : text2;
      var shorttext = text1.length > text2.length ? text2 : text1;
      var i = longtext.indexOf(shorttext);
      if (i != -1) {
        diffs = [
          new diff_match_patch.Diff(DIFF_INSERT, longtext.substring(0, i)),
          new diff_match_patch.Diff(DIFF_EQUAL, shorttext),
          new diff_match_patch.Diff(
            DIFF_INSERT,
            longtext.substring(i + shorttext.length)
          )
        ];
        if (text1.length > text2.length) {
          diffs[0][0] = diffs[2][0] = DIFF_DELETE;
        }
        return diffs;
      }
      if (shorttext.length == 1) {
        return [
          new diff_match_patch.Diff(DIFF_DELETE, text1),
          new diff_match_patch.Diff(DIFF_INSERT, text2)
        ];
      }
      var hm = this.diff_halfMatch_(text1, text2);
      if (hm) {
        var text1_a = hm[0];
        var text1_b = hm[1];
        var text2_a = hm[2];
        var text2_b = hm[3];
        var mid_common = hm[4];
        var diffs_a = this.diff_main(text1_a, text2_a, checklines, deadline);
        var diffs_b = this.diff_main(text1_b, text2_b, checklines, deadline);
        return diffs_a.concat(
          [new diff_match_patch.Diff(DIFF_EQUAL, mid_common)],
          diffs_b
        );
      }
      if (checklines && text1.length > 100 && text2.length > 100) {
        return this.diff_lineMode_(text1, text2, deadline);
      }
      return this.diff_bisect_(text1, text2, deadline);
    };
    diff_match_patch.prototype.diff_lineMode_ = function(text1, text2, deadline) {
      var a = this.diff_linesToChars_(text1, text2);
      text1 = a.chars1;
      text2 = a.chars2;
      var linearray = a.lineArray;
      var diffs = this.diff_main(text1, text2, false, deadline);
      this.diff_charsToLines_(diffs, linearray);
      this.diff_cleanupSemantic(diffs);
      diffs.push(new diff_match_patch.Diff(DIFF_EQUAL, ""));
      var pointer = 0;
      var count_delete = 0;
      var count_insert = 0;
      var text_delete = "";
      var text_insert = "";
      while (pointer < diffs.length) {
        switch (diffs[pointer][0]) {
          case DIFF_INSERT:
            count_insert++;
            text_insert += diffs[pointer][1];
            break;
          case DIFF_DELETE:
            count_delete++;
            text_delete += diffs[pointer][1];
            break;
          case DIFF_EQUAL:
            if (count_delete >= 1 && count_insert >= 1) {
              diffs.splice(
                pointer - count_delete - count_insert,
                count_delete + count_insert
              );
              pointer = pointer - count_delete - count_insert;
              var subDiff = this.diff_main(text_delete, text_insert, false, deadline);
              for (var j = subDiff.length - 1; j >= 0; j--) {
                diffs.splice(pointer, 0, subDiff[j]);
              }
              pointer = pointer + subDiff.length;
            }
            count_insert = 0;
            count_delete = 0;
            text_delete = "";
            text_insert = "";
            break;
        }
        pointer++;
      }
      diffs.pop();
      return diffs;
    };
    diff_match_patch.prototype.diff_bisect_ = function(text1, text2, deadline) {
      var text1_length = text1.length;
      var text2_length = text2.length;
      var max_d = Math.ceil((text1_length + text2_length) / 2);
      var v_offset = max_d;
      var v_length = 2 * max_d;
      var v1 = new Array(v_length);
      var v2 = new Array(v_length);
      for (var x = 0; x < v_length; x++) {
        v1[x] = -1;
        v2[x] = -1;
      }
      v1[v_offset + 1] = 0;
      v2[v_offset + 1] = 0;
      var delta = text1_length - text2_length;
      var front = delta % 2 != 0;
      var k1start = 0;
      var k1end = 0;
      var k2start = 0;
      var k2end = 0;
      for (var d = 0; d < max_d; d++) {
        if ((/* @__PURE__ */ new Date()).getTime() > deadline) {
          break;
        }
        for (var k1 = -d + k1start; k1 <= d - k1end; k1 += 2) {
          var k1_offset = v_offset + k1;
          var x1;
          if (k1 == -d || k1 != d && v1[k1_offset - 1] < v1[k1_offset + 1]) {
            x1 = v1[k1_offset + 1];
          } else {
            x1 = v1[k1_offset - 1] + 1;
          }
          var y1 = x1 - k1;
          while (x1 < text1_length && y1 < text2_length && text1.charAt(x1) == text2.charAt(y1)) {
            x1++;
            y1++;
          }
          v1[k1_offset] = x1;
          if (x1 > text1_length) {
            k1end += 2;
          } else if (y1 > text2_length) {
            k1start += 2;
          } else if (front) {
            var k2_offset = v_offset + delta - k1;
            if (k2_offset >= 0 && k2_offset < v_length && v2[k2_offset] != -1) {
              var x2 = text1_length - v2[k2_offset];
              if (x1 >= x2) {
                return this.diff_bisectSplit_(text1, text2, x1, y1, deadline);
              }
            }
          }
        }
        for (var k2 = -d + k2start; k2 <= d - k2end; k2 += 2) {
          var k2_offset = v_offset + k2;
          var x2;
          if (k2 == -d || k2 != d && v2[k2_offset - 1] < v2[k2_offset + 1]) {
            x2 = v2[k2_offset + 1];
          } else {
            x2 = v2[k2_offset - 1] + 1;
          }
          var y2 = x2 - k2;
          while (x2 < text1_length && y2 < text2_length && text1.charAt(text1_length - x2 - 1) == text2.charAt(text2_length - y2 - 1)) {
            x2++;
            y2++;
          }
          v2[k2_offset] = x2;
          if (x2 > text1_length) {
            k2end += 2;
          } else if (y2 > text2_length) {
            k2start += 2;
          } else if (!front) {
            var k1_offset = v_offset + delta - k2;
            if (k1_offset >= 0 && k1_offset < v_length && v1[k1_offset] != -1) {
              var x1 = v1[k1_offset];
              var y1 = v_offset + x1 - k1_offset;
              x2 = text1_length - x2;
              if (x1 >= x2) {
                return this.diff_bisectSplit_(text1, text2, x1, y1, deadline);
              }
            }
          }
        }
      }
      return [
        new diff_match_patch.Diff(DIFF_DELETE, text1),
        new diff_match_patch.Diff(DIFF_INSERT, text2)
      ];
    };
    diff_match_patch.prototype.diff_bisectSplit_ = function(text1, text2, x, y, deadline) {
      var text1a = text1.substring(0, x);
      var text2a = text2.substring(0, y);
      var text1b = text1.substring(x);
      var text2b = text2.substring(y);
      var diffs = this.diff_main(text1a, text2a, false, deadline);
      var diffsb = this.diff_main(text1b, text2b, false, deadline);
      return diffs.concat(diffsb);
    };
    diff_match_patch.prototype.diff_linesToChars_ = function(text1, text2) {
      var lineArray = [];
      var lineHash = {};
      lineArray[0] = "";
      function diff_linesToCharsMunge_(text) {
        var chars = "";
        var lineStart = 0;
        var lineEnd = -1;
        var lineArrayLength = lineArray.length;
        while (lineEnd < text.length - 1) {
          lineEnd = text.indexOf("\n", lineStart);
          if (lineEnd == -1) {
            lineEnd = text.length - 1;
          }
          var line = text.substring(lineStart, lineEnd + 1);
          if (lineHash.hasOwnProperty ? lineHash.hasOwnProperty(line) : lineHash[line] !== void 0) {
            chars += String.fromCharCode(lineHash[line]);
          } else {
            if (lineArrayLength == maxLines) {
              line = text.substring(lineStart);
              lineEnd = text.length;
            }
            chars += String.fromCharCode(lineArrayLength);
            lineHash[line] = lineArrayLength;
            lineArray[lineArrayLength++] = line;
          }
          lineStart = lineEnd + 1;
        }
        return chars;
      }
      var maxLines = 4e4;
      var chars1 = diff_linesToCharsMunge_(text1);
      maxLines = 65535;
      var chars2 = diff_linesToCharsMunge_(text2);
      return { chars1, chars2, lineArray };
    };
    diff_match_patch.prototype.diff_charsToLines_ = function(diffs, lineArray) {
      for (var i = 0; i < diffs.length; i++) {
        var chars = diffs[i][1];
        var text = [];
        for (var j = 0; j < chars.length; j++) {
          text[j] = lineArray[chars.charCodeAt(j)];
        }
        diffs[i][1] = text.join("");
      }
    };
    diff_match_patch.prototype.diff_commonPrefix = function(text1, text2) {
      if (!text1 || !text2 || text1.charAt(0) != text2.charAt(0)) {
        return 0;
      }
      var pointermin = 0;
      var pointermax = Math.min(text1.length, text2.length);
      var pointermid = pointermax;
      var pointerstart = 0;
      while (pointermin < pointermid) {
        if (text1.substring(pointerstart, pointermid) == text2.substring(pointerstart, pointermid)) {
          pointermin = pointermid;
          pointerstart = pointermin;
        } else {
          pointermax = pointermid;
        }
        pointermid = Math.floor((pointermax - pointermin) / 2 + pointermin);
      }
      return pointermid;
    };
    diff_match_patch.prototype.diff_commonSuffix = function(text1, text2) {
      if (!text1 || !text2 || text1.charAt(text1.length - 1) != text2.charAt(text2.length - 1)) {
        return 0;
      }
      var pointermin = 0;
      var pointermax = Math.min(text1.length, text2.length);
      var pointermid = pointermax;
      var pointerend = 0;
      while (pointermin < pointermid) {
        if (text1.substring(text1.length - pointermid, text1.length - pointerend) == text2.substring(text2.length - pointermid, text2.length - pointerend)) {
          pointermin = pointermid;
          pointerend = pointermin;
        } else {
          pointermax = pointermid;
        }
        pointermid = Math.floor((pointermax - pointermin) / 2 + pointermin);
      }
      return pointermid;
    };
    diff_match_patch.prototype.diff_commonOverlap_ = function(text1, text2) {
      var text1_length = text1.length;
      var text2_length = text2.length;
      if (text1_length == 0 || text2_length == 0) {
        return 0;
      }
      if (text1_length > text2_length) {
        text1 = text1.substring(text1_length - text2_length);
      } else if (text1_length < text2_length) {
        text2 = text2.substring(0, text1_length);
      }
      var text_length = Math.min(text1_length, text2_length);
      if (text1 == text2) {
        return text_length;
      }
      var best = 0;
      var length = 1;
      while (true) {
        var pattern = text1.substring(text_length - length);
        var found = text2.indexOf(pattern);
        if (found == -1) {
          return best;
        }
        length += found;
        if (found == 0 || text1.substring(text_length - length) == text2.substring(0, length)) {
          best = length;
          length++;
        }
      }
    };
    diff_match_patch.prototype.diff_halfMatch_ = function(text1, text2) {
      if (this.Diff_Timeout <= 0) {
        return null;
      }
      var longtext = text1.length > text2.length ? text1 : text2;
      var shorttext = text1.length > text2.length ? text2 : text1;
      if (longtext.length < 4 || shorttext.length * 2 < longtext.length) {
        return null;
      }
      var dmp2 = this;
      function diff_halfMatchI_(longtext2, shorttext2, i) {
        var seed = longtext2.substring(i, i + Math.floor(longtext2.length / 4));
        var j = -1;
        var best_common = "";
        var best_longtext_a, best_longtext_b, best_shorttext_a, best_shorttext_b;
        while ((j = shorttext2.indexOf(seed, j + 1)) != -1) {
          var prefixLength = dmp2.diff_commonPrefix(
            longtext2.substring(i),
            shorttext2.substring(j)
          );
          var suffixLength = dmp2.diff_commonSuffix(
            longtext2.substring(0, i),
            shorttext2.substring(0, j)
          );
          if (best_common.length < suffixLength + prefixLength) {
            best_common = shorttext2.substring(j - suffixLength, j) + shorttext2.substring(j, j + prefixLength);
            best_longtext_a = longtext2.substring(0, i - suffixLength);
            best_longtext_b = longtext2.substring(i + prefixLength);
            best_shorttext_a = shorttext2.substring(0, j - suffixLength);
            best_shorttext_b = shorttext2.substring(j + prefixLength);
          }
        }
        if (best_common.length * 2 >= longtext2.length) {
          return [
            best_longtext_a,
            best_longtext_b,
            best_shorttext_a,
            best_shorttext_b,
            best_common
          ];
        } else {
          return null;
        }
      }
      var hm1 = diff_halfMatchI_(
        longtext,
        shorttext,
        Math.ceil(longtext.length / 4)
      );
      var hm2 = diff_halfMatchI_(
        longtext,
        shorttext,
        Math.ceil(longtext.length / 2)
      );
      var hm;
      if (!hm1 && !hm2) {
        return null;
      } else if (!hm2) {
        hm = hm1;
      } else if (!hm1) {
        hm = hm2;
      } else {
        hm = hm1[4].length > hm2[4].length ? hm1 : hm2;
      }
      var text1_a, text1_b, text2_a, text2_b;
      if (text1.length > text2.length) {
        text1_a = hm[0];
        text1_b = hm[1];
        text2_a = hm[2];
        text2_b = hm[3];
      } else {
        text2_a = hm[0];
        text2_b = hm[1];
        text1_a = hm[2];
        text1_b = hm[3];
      }
      var mid_common = hm[4];
      return [text1_a, text1_b, text2_a, text2_b, mid_common];
    };
    diff_match_patch.prototype.diff_cleanupSemantic = function(diffs) {
      var changes = false;
      var equalities = [];
      var equalitiesLength = 0;
      var lastEquality = null;
      var pointer = 0;
      var length_insertions1 = 0;
      var length_deletions1 = 0;
      var length_insertions2 = 0;
      var length_deletions2 = 0;
      while (pointer < diffs.length) {
        if (diffs[pointer][0] == DIFF_EQUAL) {
          equalities[equalitiesLength++] = pointer;
          length_insertions1 = length_insertions2;
          length_deletions1 = length_deletions2;
          length_insertions2 = 0;
          length_deletions2 = 0;
          lastEquality = diffs[pointer][1];
        } else {
          if (diffs[pointer][0] == DIFF_INSERT) {
            length_insertions2 += diffs[pointer][1].length;
          } else {
            length_deletions2 += diffs[pointer][1].length;
          }
          if (lastEquality && lastEquality.length <= Math.max(length_insertions1, length_deletions1) && lastEquality.length <= Math.max(
            length_insertions2,
            length_deletions2
          )) {
            diffs.splice(
              equalities[equalitiesLength - 1],
              0,
              new diff_match_patch.Diff(DIFF_DELETE, lastEquality)
            );
            diffs[equalities[equalitiesLength - 1] + 1][0] = DIFF_INSERT;
            equalitiesLength--;
            equalitiesLength--;
            pointer = equalitiesLength > 0 ? equalities[equalitiesLength - 1] : -1;
            length_insertions1 = 0;
            length_deletions1 = 0;
            length_insertions2 = 0;
            length_deletions2 = 0;
            lastEquality = null;
            changes = true;
          }
        }
        pointer++;
      }
      if (changes) {
        this.diff_cleanupMerge(diffs);
      }
      this.diff_cleanupSemanticLossless(diffs);
      pointer = 1;
      while (pointer < diffs.length) {
        if (diffs[pointer - 1][0] == DIFF_DELETE && diffs[pointer][0] == DIFF_INSERT) {
          var deletion = diffs[pointer - 1][1];
          var insertion = diffs[pointer][1];
          var overlap_length1 = this.diff_commonOverlap_(deletion, insertion);
          var overlap_length2 = this.diff_commonOverlap_(insertion, deletion);
          if (overlap_length1 >= overlap_length2) {
            if (overlap_length1 >= deletion.length / 2 || overlap_length1 >= insertion.length / 2) {
              diffs.splice(pointer, 0, new diff_match_patch.Diff(
                DIFF_EQUAL,
                insertion.substring(0, overlap_length1)
              ));
              diffs[pointer - 1][1] = deletion.substring(0, deletion.length - overlap_length1);
              diffs[pointer + 1][1] = insertion.substring(overlap_length1);
              pointer++;
            }
          } else {
            if (overlap_length2 >= deletion.length / 2 || overlap_length2 >= insertion.length / 2) {
              diffs.splice(pointer, 0, new diff_match_patch.Diff(
                DIFF_EQUAL,
                deletion.substring(0, overlap_length2)
              ));
              diffs[pointer - 1][0] = DIFF_INSERT;
              diffs[pointer - 1][1] = insertion.substring(0, insertion.length - overlap_length2);
              diffs[pointer + 1][0] = DIFF_DELETE;
              diffs[pointer + 1][1] = deletion.substring(overlap_length2);
              pointer++;
            }
          }
          pointer++;
        }
        pointer++;
      }
    };
    diff_match_patch.prototype.diff_cleanupSemanticLossless = function(diffs) {
      function diff_cleanupSemanticScore_(one, two) {
        if (!one || !two) {
          return 6;
        }
        var char1 = one.charAt(one.length - 1);
        var char2 = two.charAt(0);
        var nonAlphaNumeric1 = char1.match(diff_match_patch.nonAlphaNumericRegex_);
        var nonAlphaNumeric2 = char2.match(diff_match_patch.nonAlphaNumericRegex_);
        var whitespace1 = nonAlphaNumeric1 && char1.match(diff_match_patch.whitespaceRegex_);
        var whitespace2 = nonAlphaNumeric2 && char2.match(diff_match_patch.whitespaceRegex_);
        var lineBreak1 = whitespace1 && char1.match(diff_match_patch.linebreakRegex_);
        var lineBreak2 = whitespace2 && char2.match(diff_match_patch.linebreakRegex_);
        var blankLine1 = lineBreak1 && one.match(diff_match_patch.blanklineEndRegex_);
        var blankLine2 = lineBreak2 && two.match(diff_match_patch.blanklineStartRegex_);
        if (blankLine1 || blankLine2) {
          return 5;
        } else if (lineBreak1 || lineBreak2) {
          return 4;
        } else if (nonAlphaNumeric1 && !whitespace1 && whitespace2) {
          return 3;
        } else if (whitespace1 || whitespace2) {
          return 2;
        } else if (nonAlphaNumeric1 || nonAlphaNumeric2) {
          return 1;
        }
        return 0;
      }
      var pointer = 1;
      while (pointer < diffs.length - 1) {
        if (diffs[pointer - 1][0] == DIFF_EQUAL && diffs[pointer + 1][0] == DIFF_EQUAL) {
          var equality1 = diffs[pointer - 1][1];
          var edit = diffs[pointer][1];
          var equality2 = diffs[pointer + 1][1];
          var commonOffset = this.diff_commonSuffix(equality1, edit);
          if (commonOffset) {
            var commonString = edit.substring(edit.length - commonOffset);
            equality1 = equality1.substring(0, equality1.length - commonOffset);
            edit = commonString + edit.substring(0, edit.length - commonOffset);
            equality2 = commonString + equality2;
          }
          var bestEquality1 = equality1;
          var bestEdit = edit;
          var bestEquality2 = equality2;
          var bestScore = diff_cleanupSemanticScore_(equality1, edit) + diff_cleanupSemanticScore_(edit, equality2);
          while (edit.charAt(0) === equality2.charAt(0)) {
            equality1 += edit.charAt(0);
            edit = edit.substring(1) + equality2.charAt(0);
            equality2 = equality2.substring(1);
            var score = diff_cleanupSemanticScore_(equality1, edit) + diff_cleanupSemanticScore_(edit, equality2);
            if (score >= bestScore) {
              bestScore = score;
              bestEquality1 = equality1;
              bestEdit = edit;
              bestEquality2 = equality2;
            }
          }
          if (diffs[pointer - 1][1] != bestEquality1) {
            if (bestEquality1) {
              diffs[pointer - 1][1] = bestEquality1;
            } else {
              diffs.splice(pointer - 1, 1);
              pointer--;
            }
            diffs[pointer][1] = bestEdit;
            if (bestEquality2) {
              diffs[pointer + 1][1] = bestEquality2;
            } else {
              diffs.splice(pointer + 1, 1);
              pointer--;
            }
          }
        }
        pointer++;
      }
    };
    diff_match_patch.nonAlphaNumericRegex_ = /[^a-zA-Z0-9]/;
    diff_match_patch.whitespaceRegex_ = /\s/;
    diff_match_patch.linebreakRegex_ = /[\r\n]/;
    diff_match_patch.blanklineEndRegex_ = /\n\r?\n$/;
    diff_match_patch.blanklineStartRegex_ = /^\r?\n\r?\n/;
    diff_match_patch.prototype.diff_cleanupEfficiency = function(diffs) {
      var changes = false;
      var equalities = [];
      var equalitiesLength = 0;
      var lastEquality = null;
      var pointer = 0;
      var pre_ins = false;
      var pre_del = false;
      var post_ins = false;
      var post_del = false;
      while (pointer < diffs.length) {
        if (diffs[pointer][0] == DIFF_EQUAL) {
          if (diffs[pointer][1].length < this.Diff_EditCost && (post_ins || post_del)) {
            equalities[equalitiesLength++] = pointer;
            pre_ins = post_ins;
            pre_del = post_del;
            lastEquality = diffs[pointer][1];
          } else {
            equalitiesLength = 0;
            lastEquality = null;
          }
          post_ins = post_del = false;
        } else {
          if (diffs[pointer][0] == DIFF_DELETE) {
            post_del = true;
          } else {
            post_ins = true;
          }
          if (lastEquality && (pre_ins && pre_del && post_ins && post_del || lastEquality.length < this.Diff_EditCost / 2 && pre_ins + pre_del + post_ins + post_del == 3)) {
            diffs.splice(
              equalities[equalitiesLength - 1],
              0,
              new diff_match_patch.Diff(DIFF_DELETE, lastEquality)
            );
            diffs[equalities[equalitiesLength - 1] + 1][0] = DIFF_INSERT;
            equalitiesLength--;
            lastEquality = null;
            if (pre_ins && pre_del) {
              post_ins = post_del = true;
              equalitiesLength = 0;
            } else {
              equalitiesLength--;
              pointer = equalitiesLength > 0 ? equalities[equalitiesLength - 1] : -1;
              post_ins = post_del = false;
            }
            changes = true;
          }
        }
        pointer++;
      }
      if (changes) {
        this.diff_cleanupMerge(diffs);
      }
    };
    diff_match_patch.prototype.diff_cleanupMerge = function(diffs) {
      diffs.push(new diff_match_patch.Diff(DIFF_EQUAL, ""));
      var pointer = 0;
      var count_delete = 0;
      var count_insert = 0;
      var text_delete = "";
      var text_insert = "";
      var commonlength;
      while (pointer < diffs.length) {
        switch (diffs[pointer][0]) {
          case DIFF_INSERT:
            count_insert++;
            text_insert += diffs[pointer][1];
            pointer++;
            break;
          case DIFF_DELETE:
            count_delete++;
            text_delete += diffs[pointer][1];
            pointer++;
            break;
          case DIFF_EQUAL:
            if (count_delete + count_insert > 1) {
              if (count_delete !== 0 && count_insert !== 0) {
                commonlength = this.diff_commonPrefix(text_insert, text_delete);
                if (commonlength !== 0) {
                  if (pointer - count_delete - count_insert > 0 && diffs[pointer - count_delete - count_insert - 1][0] == DIFF_EQUAL) {
                    diffs[pointer - count_delete - count_insert - 1][1] += text_insert.substring(0, commonlength);
                  } else {
                    diffs.splice(0, 0, new diff_match_patch.Diff(
                      DIFF_EQUAL,
                      text_insert.substring(0, commonlength)
                    ));
                    pointer++;
                  }
                  text_insert = text_insert.substring(commonlength);
                  text_delete = text_delete.substring(commonlength);
                }
                commonlength = this.diff_commonSuffix(text_insert, text_delete);
                if (commonlength !== 0) {
                  diffs[pointer][1] = text_insert.substring(text_insert.length - commonlength) + diffs[pointer][1];
                  text_insert = text_insert.substring(0, text_insert.length - commonlength);
                  text_delete = text_delete.substring(0, text_delete.length - commonlength);
                }
              }
              pointer -= count_delete + count_insert;
              diffs.splice(pointer, count_delete + count_insert);
              if (text_delete.length) {
                diffs.splice(
                  pointer,
                  0,
                  new diff_match_patch.Diff(DIFF_DELETE, text_delete)
                );
                pointer++;
              }
              if (text_insert.length) {
                diffs.splice(
                  pointer,
                  0,
                  new diff_match_patch.Diff(DIFF_INSERT, text_insert)
                );
                pointer++;
              }
              pointer++;
            } else if (pointer !== 0 && diffs[pointer - 1][0] == DIFF_EQUAL) {
              diffs[pointer - 1][1] += diffs[pointer][1];
              diffs.splice(pointer, 1);
            } else {
              pointer++;
            }
            count_insert = 0;
            count_delete = 0;
            text_delete = "";
            text_insert = "";
            break;
        }
      }
      if (diffs[diffs.length - 1][1] === "") {
        diffs.pop();
      }
      var changes = false;
      pointer = 1;
      while (pointer < diffs.length - 1) {
        if (diffs[pointer - 1][0] == DIFF_EQUAL && diffs[pointer + 1][0] == DIFF_EQUAL) {
          if (diffs[pointer][1].substring(diffs[pointer][1].length - diffs[pointer - 1][1].length) == diffs[pointer - 1][1]) {
            diffs[pointer][1] = diffs[pointer - 1][1] + diffs[pointer][1].substring(0, diffs[pointer][1].length - diffs[pointer - 1][1].length);
            diffs[pointer + 1][1] = diffs[pointer - 1][1] + diffs[pointer + 1][1];
            diffs.splice(pointer - 1, 1);
            changes = true;
          } else if (diffs[pointer][1].substring(0, diffs[pointer + 1][1].length) == diffs[pointer + 1][1]) {
            diffs[pointer - 1][1] += diffs[pointer + 1][1];
            diffs[pointer][1] = diffs[pointer][1].substring(diffs[pointer + 1][1].length) + diffs[pointer + 1][1];
            diffs.splice(pointer + 1, 1);
            changes = true;
          }
        }
        pointer++;
      }
      if (changes) {
        this.diff_cleanupMerge(diffs);
      }
    };
    diff_match_patch.prototype.diff_xIndex = function(diffs, loc) {
      var chars1 = 0;
      var chars2 = 0;
      var last_chars1 = 0;
      var last_chars2 = 0;
      var x;
      for (x = 0; x < diffs.length; x++) {
        if (diffs[x][0] !== DIFF_INSERT) {
          chars1 += diffs[x][1].length;
        }
        if (diffs[x][0] !== DIFF_DELETE) {
          chars2 += diffs[x][1].length;
        }
        if (chars1 > loc) {
          break;
        }
        last_chars1 = chars1;
        last_chars2 = chars2;
      }
      if (diffs.length != x && diffs[x][0] === DIFF_DELETE) {
        return last_chars2;
      }
      return last_chars2 + (loc - last_chars1);
    };
    diff_match_patch.prototype.diff_prettyHtml = function(diffs) {
      var html = [];
      var pattern_amp = /&/g;
      var pattern_lt = /</g;
      var pattern_gt = />/g;
      var pattern_para = /\n/g;
      for (var x = 0; x < diffs.length; x++) {
        var op = diffs[x][0];
        var data = diffs[x][1];
        var text = data.replace(pattern_amp, "&amp;").replace(pattern_lt, "&lt;").replace(pattern_gt, "&gt;").replace(pattern_para, "&para;<br>");
        switch (op) {
          case DIFF_INSERT:
            html[x] = '<ins style="background:#e6ffe6;">' + text + "</ins>";
            break;
          case DIFF_DELETE:
            html[x] = '<del style="background:#ffe6e6;">' + text + "</del>";
            break;
          case DIFF_EQUAL:
            html[x] = "<span>" + text + "</span>";
            break;
        }
      }
      return html.join("");
    };
    diff_match_patch.prototype.diff_text1 = function(diffs) {
      var text = [];
      for (var x = 0; x < diffs.length; x++) {
        if (diffs[x][0] !== DIFF_INSERT) {
          text[x] = diffs[x][1];
        }
      }
      return text.join("");
    };
    diff_match_patch.prototype.diff_text2 = function(diffs) {
      var text = [];
      for (var x = 0; x < diffs.length; x++) {
        if (diffs[x][0] !== DIFF_DELETE) {
          text[x] = diffs[x][1];
        }
      }
      return text.join("");
    };
    diff_match_patch.prototype.diff_levenshtein = function(diffs) {
      var levenshtein = 0;
      var insertions = 0;
      var deletions = 0;
      for (var x = 0; x < diffs.length; x++) {
        var op = diffs[x][0];
        var data = diffs[x][1];
        switch (op) {
          case DIFF_INSERT:
            insertions += data.length;
            break;
          case DIFF_DELETE:
            deletions += data.length;
            break;
          case DIFF_EQUAL:
            levenshtein += Math.max(insertions, deletions);
            insertions = 0;
            deletions = 0;
            break;
        }
      }
      levenshtein += Math.max(insertions, deletions);
      return levenshtein;
    };
    diff_match_patch.prototype.diff_toDelta = function(diffs) {
      var text = [];
      for (var x = 0; x < diffs.length; x++) {
        switch (diffs[x][0]) {
          case DIFF_INSERT:
            text[x] = "+" + encodeURI(diffs[x][1]);
            break;
          case DIFF_DELETE:
            text[x] = "-" + diffs[x][1].length;
            break;
          case DIFF_EQUAL:
            text[x] = "=" + diffs[x][1].length;
            break;
        }
      }
      return text.join("	").replace(/%20/g, " ");
    };
    diff_match_patch.prototype.diff_fromDelta = function(text1, delta) {
      var diffs = [];
      var diffsLength = 0;
      var pointer = 0;
      var tokens = delta.split(/\t/g);
      for (var x = 0; x < tokens.length; x++) {
        var param = tokens[x].substring(1);
        switch (tokens[x].charAt(0)) {
          case "+":
            try {
              diffs[diffsLength++] = new diff_match_patch.Diff(DIFF_INSERT, decodeURI(param));
            } catch (ex) {
              throw new Error("Illegal escape in diff_fromDelta: " + param);
            }
            break;
          case "-":
          // Fall through.
          case "=":
            var n = parseInt(param, 10);
            if (isNaN(n) || n < 0) {
              throw new Error("Invalid number in diff_fromDelta: " + param);
            }
            var text = text1.substring(pointer, pointer += n);
            if (tokens[x].charAt(0) == "=") {
              diffs[diffsLength++] = new diff_match_patch.Diff(DIFF_EQUAL, text);
            } else {
              diffs[diffsLength++] = new diff_match_patch.Diff(DIFF_DELETE, text);
            }
            break;
          default:
            if (tokens[x]) {
              throw new Error("Invalid diff operation in diff_fromDelta: " + tokens[x]);
            }
        }
      }
      if (pointer != text1.length) {
        throw new Error("Delta length (" + pointer + ") does not equal source text length (" + text1.length + ").");
      }
      return diffs;
    };
    diff_match_patch.prototype.match_main = function(text, pattern, loc) {
      if (text == null || pattern == null || loc == null) {
        throw new Error("Null input. (match_main)");
      }
      loc = Math.max(0, Math.min(loc, text.length));
      if (text == pattern) {
        return 0;
      } else if (!text.length) {
        return -1;
      } else if (text.substring(loc, loc + pattern.length) == pattern) {
        return loc;
      } else {
        return this.match_bitap_(text, pattern, loc);
      }
    };
    diff_match_patch.prototype.match_bitap_ = function(text, pattern, loc) {
      if (pattern.length > this.Match_MaxBits) {
        throw new Error("Pattern too long for this browser.");
      }
      var s = this.match_alphabet_(pattern);
      var dmp2 = this;
      function match_bitapScore_(e, x) {
        var accuracy = e / pattern.length;
        var proximity = Math.abs(loc - x);
        if (!dmp2.Match_Distance) {
          return proximity ? 1 : accuracy;
        }
        return accuracy + proximity / dmp2.Match_Distance;
      }
      var score_threshold = this.Match_Threshold;
      var best_loc = text.indexOf(pattern, loc);
      if (best_loc != -1) {
        score_threshold = Math.min(match_bitapScore_(0, best_loc), score_threshold);
        best_loc = text.lastIndexOf(pattern, loc + pattern.length);
        if (best_loc != -1) {
          score_threshold = Math.min(match_bitapScore_(0, best_loc), score_threshold);
        }
      }
      var matchmask = 1 << pattern.length - 1;
      best_loc = -1;
      var bin_min, bin_mid;
      var bin_max = pattern.length + text.length;
      var last_rd;
      for (var d = 0; d < pattern.length; d++) {
        bin_min = 0;
        bin_mid = bin_max;
        while (bin_min < bin_mid) {
          if (match_bitapScore_(d, loc + bin_mid) <= score_threshold) {
            bin_min = bin_mid;
          } else {
            bin_max = bin_mid;
          }
          bin_mid = Math.floor((bin_max - bin_min) / 2 + bin_min);
        }
        bin_max = bin_mid;
        var start = Math.max(1, loc - bin_mid + 1);
        var finish = Math.min(loc + bin_mid, text.length) + pattern.length;
        var rd = Array(finish + 2);
        rd[finish + 1] = (1 << d) - 1;
        for (var j = finish; j >= start; j--) {
          var charMatch = s[text.charAt(j - 1)];
          if (d === 0) {
            rd[j] = (rd[j + 1] << 1 | 1) & charMatch;
          } else {
            rd[j] = (rd[j + 1] << 1 | 1) & charMatch | ((last_rd[j + 1] | last_rd[j]) << 1 | 1) | last_rd[j + 1];
          }
          if (rd[j] & matchmask) {
            var score = match_bitapScore_(d, j - 1);
            if (score <= score_threshold) {
              score_threshold = score;
              best_loc = j - 1;
              if (best_loc > loc) {
                start = Math.max(1, 2 * loc - best_loc);
              } else {
                break;
              }
            }
          }
        }
        if (match_bitapScore_(d + 1, loc) > score_threshold) {
          break;
        }
        last_rd = rd;
      }
      return best_loc;
    };
    diff_match_patch.prototype.match_alphabet_ = function(pattern) {
      var s = {};
      for (var i = 0; i < pattern.length; i++) {
        s[pattern.charAt(i)] = 0;
      }
      for (var i = 0; i < pattern.length; i++) {
        s[pattern.charAt(i)] |= 1 << pattern.length - i - 1;
      }
      return s;
    };
    diff_match_patch.prototype.patch_addContext_ = function(patch, text) {
      if (text.length == 0) {
        return;
      }
      if (patch.start2 === null) {
        throw Error("patch not initialized");
      }
      var pattern = text.substring(patch.start2, patch.start2 + patch.length1);
      var padding = 0;
      while (text.indexOf(pattern) != text.lastIndexOf(pattern) && pattern.length < this.Match_MaxBits - this.Patch_Margin - this.Patch_Margin) {
        padding += this.Patch_Margin;
        pattern = text.substring(
          patch.start2 - padding,
          patch.start2 + patch.length1 + padding
        );
      }
      padding += this.Patch_Margin;
      var prefix = text.substring(patch.start2 - padding, patch.start2);
      if (prefix) {
        patch.diffs.unshift(new diff_match_patch.Diff(DIFF_EQUAL, prefix));
      }
      var suffix = text.substring(
        patch.start2 + patch.length1,
        patch.start2 + patch.length1 + padding
      );
      if (suffix) {
        patch.diffs.push(new diff_match_patch.Diff(DIFF_EQUAL, suffix));
      }
      patch.start1 -= prefix.length;
      patch.start2 -= prefix.length;
      patch.length1 += prefix.length + suffix.length;
      patch.length2 += prefix.length + suffix.length;
    };
    diff_match_patch.prototype.patch_make = function(a, opt_b, opt_c) {
      var text1, diffs;
      if (typeof a == "string" && typeof opt_b == "string" && typeof opt_c == "undefined") {
        text1 = /** @type {string} */
        a;
        diffs = this.diff_main(
          text1,
          /** @type {string} */
          opt_b,
          true
        );
        if (diffs.length > 2) {
          this.diff_cleanupSemantic(diffs);
          this.diff_cleanupEfficiency(diffs);
        }
      } else if (a && typeof a == "object" && typeof opt_b == "undefined" && typeof opt_c == "undefined") {
        diffs = /** @type {!Array.<!diff_match_patch.Diff>} */
        a;
        text1 = this.diff_text1(diffs);
      } else if (typeof a == "string" && opt_b && typeof opt_b == "object" && typeof opt_c == "undefined") {
        text1 = /** @type {string} */
        a;
        diffs = /** @type {!Array.<!diff_match_patch.Diff>} */
        opt_b;
      } else if (typeof a == "string" && typeof opt_b == "string" && opt_c && typeof opt_c == "object") {
        text1 = /** @type {string} */
        a;
        diffs = /** @type {!Array.<!diff_match_patch.Diff>} */
        opt_c;
      } else {
        throw new Error("Unknown call format to patch_make.");
      }
      if (diffs.length === 0) {
        return [];
      }
      var patches = [];
      var patch = new diff_match_patch.patch_obj();
      var patchDiffLength = 0;
      var char_count1 = 0;
      var char_count2 = 0;
      var prepatch_text = text1;
      var postpatch_text = text1;
      for (var x = 0; x < diffs.length; x++) {
        var diff_type = diffs[x][0];
        var diff_text = diffs[x][1];
        if (!patchDiffLength && diff_type !== DIFF_EQUAL) {
          patch.start1 = char_count1;
          patch.start2 = char_count2;
        }
        switch (diff_type) {
          case DIFF_INSERT:
            patch.diffs[patchDiffLength++] = diffs[x];
            patch.length2 += diff_text.length;
            postpatch_text = postpatch_text.substring(0, char_count2) + diff_text + postpatch_text.substring(char_count2);
            break;
          case DIFF_DELETE:
            patch.length1 += diff_text.length;
            patch.diffs[patchDiffLength++] = diffs[x];
            postpatch_text = postpatch_text.substring(0, char_count2) + postpatch_text.substring(char_count2 + diff_text.length);
            break;
          case DIFF_EQUAL:
            if (diff_text.length <= 2 * this.Patch_Margin && patchDiffLength && diffs.length != x + 1) {
              patch.diffs[patchDiffLength++] = diffs[x];
              patch.length1 += diff_text.length;
              patch.length2 += diff_text.length;
            } else if (diff_text.length >= 2 * this.Patch_Margin) {
              if (patchDiffLength) {
                this.patch_addContext_(patch, prepatch_text);
                patches.push(patch);
                patch = new diff_match_patch.patch_obj();
                patchDiffLength = 0;
                prepatch_text = postpatch_text;
                char_count1 = char_count2;
              }
            }
            break;
        }
        if (diff_type !== DIFF_INSERT) {
          char_count1 += diff_text.length;
        }
        if (diff_type !== DIFF_DELETE) {
          char_count2 += diff_text.length;
        }
      }
      if (patchDiffLength) {
        this.patch_addContext_(patch, prepatch_text);
        patches.push(patch);
      }
      return patches;
    };
    diff_match_patch.prototype.patch_deepCopy = function(patches) {
      var patchesCopy = [];
      for (var x = 0; x < patches.length; x++) {
        var patch = patches[x];
        var patchCopy = new diff_match_patch.patch_obj();
        patchCopy.diffs = [];
        for (var y = 0; y < patch.diffs.length; y++) {
          patchCopy.diffs[y] = new diff_match_patch.Diff(patch.diffs[y][0], patch.diffs[y][1]);
        }
        patchCopy.start1 = patch.start1;
        patchCopy.start2 = patch.start2;
        patchCopy.length1 = patch.length1;
        patchCopy.length2 = patch.length2;
        patchesCopy[x] = patchCopy;
      }
      return patchesCopy;
    };
    diff_match_patch.prototype.patch_apply = function(patches, text) {
      if (patches.length == 0) {
        return [text, []];
      }
      patches = this.patch_deepCopy(patches);
      var nullPadding = this.patch_addPadding(patches);
      text = nullPadding + text + nullPadding;
      this.patch_splitMax(patches);
      var delta = 0;
      var results = [];
      for (var x = 0; x < patches.length; x++) {
        var expected_loc = patches[x].start2 + delta;
        var text1 = this.diff_text1(patches[x].diffs);
        var start_loc;
        var end_loc = -1;
        if (text1.length > this.Match_MaxBits) {
          start_loc = this.match_main(
            text,
            text1.substring(0, this.Match_MaxBits),
            expected_loc
          );
          if (start_loc != -1) {
            end_loc = this.match_main(
              text,
              text1.substring(text1.length - this.Match_MaxBits),
              expected_loc + text1.length - this.Match_MaxBits
            );
            if (end_loc == -1 || start_loc >= end_loc) {
              start_loc = -1;
            }
          }
        } else {
          start_loc = this.match_main(text, text1, expected_loc);
        }
        if (start_loc == -1) {
          results[x] = false;
          delta -= patches[x].length2 - patches[x].length1;
        } else {
          results[x] = true;
          delta = start_loc - expected_loc;
          var text2;
          if (end_loc == -1) {
            text2 = text.substring(start_loc, start_loc + text1.length);
          } else {
            text2 = text.substring(start_loc, end_loc + this.Match_MaxBits);
          }
          if (text1 == text2) {
            text = text.substring(0, start_loc) + this.diff_text2(patches[x].diffs) + text.substring(start_loc + text1.length);
          } else {
            var diffs = this.diff_main(text1, text2, false);
            if (text1.length > this.Match_MaxBits && this.diff_levenshtein(diffs) / text1.length > this.Patch_DeleteThreshold) {
              results[x] = false;
            } else {
              this.diff_cleanupSemanticLossless(diffs);
              var index1 = 0;
              var index2;
              for (var y = 0; y < patches[x].diffs.length; y++) {
                var mod = patches[x].diffs[y];
                if (mod[0] !== DIFF_EQUAL) {
                  index2 = this.diff_xIndex(diffs, index1);
                }
                if (mod[0] === DIFF_INSERT) {
                  text = text.substring(0, start_loc + index2) + mod[1] + text.substring(start_loc + index2);
                } else if (mod[0] === DIFF_DELETE) {
                  text = text.substring(0, start_loc + index2) + text.substring(start_loc + this.diff_xIndex(
                    diffs,
                    index1 + mod[1].length
                  ));
                }
                if (mod[0] !== DIFF_DELETE) {
                  index1 += mod[1].length;
                }
              }
            }
          }
        }
      }
      text = text.substring(nullPadding.length, text.length - nullPadding.length);
      return [text, results];
    };
    diff_match_patch.prototype.patch_addPadding = function(patches) {
      var paddingLength = this.Patch_Margin;
      var nullPadding = "";
      for (var x = 1; x <= paddingLength; x++) {
        nullPadding += String.fromCharCode(x);
      }
      for (var x = 0; x < patches.length; x++) {
        patches[x].start1 += paddingLength;
        patches[x].start2 += paddingLength;
      }
      var patch = patches[0];
      var diffs = patch.diffs;
      if (diffs.length == 0 || diffs[0][0] != DIFF_EQUAL) {
        diffs.unshift(new diff_match_patch.Diff(DIFF_EQUAL, nullPadding));
        patch.start1 -= paddingLength;
        patch.start2 -= paddingLength;
        patch.length1 += paddingLength;
        patch.length2 += paddingLength;
      } else if (paddingLength > diffs[0][1].length) {
        var extraLength = paddingLength - diffs[0][1].length;
        diffs[0][1] = nullPadding.substring(diffs[0][1].length) + diffs[0][1];
        patch.start1 -= extraLength;
        patch.start2 -= extraLength;
        patch.length1 += extraLength;
        patch.length2 += extraLength;
      }
      patch = patches[patches.length - 1];
      diffs = patch.diffs;
      if (diffs.length == 0 || diffs[diffs.length - 1][0] != DIFF_EQUAL) {
        diffs.push(new diff_match_patch.Diff(DIFF_EQUAL, nullPadding));
        patch.length1 += paddingLength;
        patch.length2 += paddingLength;
      } else if (paddingLength > diffs[diffs.length - 1][1].length) {
        var extraLength = paddingLength - diffs[diffs.length - 1][1].length;
        diffs[diffs.length - 1][1] += nullPadding.substring(0, extraLength);
        patch.length1 += extraLength;
        patch.length2 += extraLength;
      }
      return nullPadding;
    };
    diff_match_patch.prototype.patch_splitMax = function(patches) {
      var patch_size = this.Match_MaxBits;
      for (var x = 0; x < patches.length; x++) {
        if (patches[x].length1 <= patch_size) {
          continue;
        }
        var bigpatch = patches[x];
        patches.splice(x--, 1);
        var start1 = bigpatch.start1;
        var start2 = bigpatch.start2;
        var precontext = "";
        while (bigpatch.diffs.length !== 0) {
          var patch = new diff_match_patch.patch_obj();
          var empty = true;
          patch.start1 = start1 - precontext.length;
          patch.start2 = start2 - precontext.length;
          if (precontext !== "") {
            patch.length1 = patch.length2 = precontext.length;
            patch.diffs.push(new diff_match_patch.Diff(DIFF_EQUAL, precontext));
          }
          while (bigpatch.diffs.length !== 0 && patch.length1 < patch_size - this.Patch_Margin) {
            var diff_type = bigpatch.diffs[0][0];
            var diff_text = bigpatch.diffs[0][1];
            if (diff_type === DIFF_INSERT) {
              patch.length2 += diff_text.length;
              start2 += diff_text.length;
              patch.diffs.push(bigpatch.diffs.shift());
              empty = false;
            } else if (diff_type === DIFF_DELETE && patch.diffs.length == 1 && patch.diffs[0][0] == DIFF_EQUAL && diff_text.length > 2 * patch_size) {
              patch.length1 += diff_text.length;
              start1 += diff_text.length;
              empty = false;
              patch.diffs.push(new diff_match_patch.Diff(diff_type, diff_text));
              bigpatch.diffs.shift();
            } else {
              diff_text = diff_text.substring(
                0,
                patch_size - patch.length1 - this.Patch_Margin
              );
              patch.length1 += diff_text.length;
              start1 += diff_text.length;
              if (diff_type === DIFF_EQUAL) {
                patch.length2 += diff_text.length;
                start2 += diff_text.length;
              } else {
                empty = false;
              }
              patch.diffs.push(new diff_match_patch.Diff(diff_type, diff_text));
              if (diff_text == bigpatch.diffs[0][1]) {
                bigpatch.diffs.shift();
              } else {
                bigpatch.diffs[0][1] = bigpatch.diffs[0][1].substring(diff_text.length);
              }
            }
          }
          precontext = this.diff_text2(patch.diffs);
          precontext = precontext.substring(precontext.length - this.Patch_Margin);
          var postcontext = this.diff_text1(bigpatch.diffs).substring(0, this.Patch_Margin);
          if (postcontext !== "") {
            patch.length1 += postcontext.length;
            patch.length2 += postcontext.length;
            if (patch.diffs.length !== 0 && patch.diffs[patch.diffs.length - 1][0] === DIFF_EQUAL) {
              patch.diffs[patch.diffs.length - 1][1] += postcontext;
            } else {
              patch.diffs.push(new diff_match_patch.Diff(DIFF_EQUAL, postcontext));
            }
          }
          if (!empty) {
            patches.splice(++x, 0, patch);
          }
        }
      }
    };
    diff_match_patch.prototype.patch_toText = function(patches) {
      var text = [];
      for (var x = 0; x < patches.length; x++) {
        text[x] = patches[x];
      }
      return text.join("");
    };
    diff_match_patch.prototype.patch_fromText = function(textline) {
      var patches = [];
      if (!textline) {
        return patches;
      }
      var text = textline.split("\n");
      var textPointer = 0;
      var patchHeader = /^@@ -(\d+),?(\d*) \+(\d+),?(\d*) @@$/;
      while (textPointer < text.length) {
        var m = text[textPointer].match(patchHeader);
        if (!m) {
          throw new Error("Invalid patch string: " + text[textPointer]);
        }
        var patch = new diff_match_patch.patch_obj();
        patches.push(patch);
        patch.start1 = parseInt(m[1], 10);
        if (m[2] === "") {
          patch.start1--;
          patch.length1 = 1;
        } else if (m[2] == "0") {
          patch.length1 = 0;
        } else {
          patch.start1--;
          patch.length1 = parseInt(m[2], 10);
        }
        patch.start2 = parseInt(m[3], 10);
        if (m[4] === "") {
          patch.start2--;
          patch.length2 = 1;
        } else if (m[4] == "0") {
          patch.length2 = 0;
        } else {
          patch.start2--;
          patch.length2 = parseInt(m[4], 10);
        }
        textPointer++;
        while (textPointer < text.length) {
          var sign = text[textPointer].charAt(0);
          try {
            var line = decodeURI(text[textPointer].substring(1));
          } catch (ex) {
            throw new Error("Illegal escape in patch_fromText: " + line);
          }
          if (sign == "-") {
            patch.diffs.push(new diff_match_patch.Diff(DIFF_DELETE, line));
          } else if (sign == "+") {
            patch.diffs.push(new diff_match_patch.Diff(DIFF_INSERT, line));
          } else if (sign == " ") {
            patch.diffs.push(new diff_match_patch.Diff(DIFF_EQUAL, line));
          } else if (sign == "@") {
            break;
          } else if (sign === "") {
          } else {
            throw new Error('Invalid patch mode "' + sign + '" in: ' + line);
          }
          textPointer++;
        }
      }
      return patches;
    };
    diff_match_patch.patch_obj = function() {
      this.diffs = [];
      this.start1 = null;
      this.start2 = null;
      this.length1 = 0;
      this.length2 = 0;
    };
    diff_match_patch.patch_obj.prototype.toString = function() {
      var coords1, coords2;
      if (this.length1 === 0) {
        coords1 = this.start1 + ",0";
      } else if (this.length1 == 1) {
        coords1 = this.start1 + 1;
      } else {
        coords1 = this.start1 + 1 + "," + this.length1;
      }
      if (this.length2 === 0) {
        coords2 = this.start2 + ",0";
      } else if (this.length2 == 1) {
        coords2 = this.start2 + 1;
      } else {
        coords2 = this.start2 + 1 + "," + this.length2;
      }
      var text = ["@@ -" + coords1 + " +" + coords2 + " @@\n"];
      var op;
      for (var x = 0; x < this.diffs.length; x++) {
        switch (this.diffs[x][0]) {
          case DIFF_INSERT:
            op = "+";
            break;
          case DIFF_DELETE:
            op = "-";
            break;
          case DIFF_EQUAL:
            op = " ";
            break;
        }
        text[x + 1] = op + encodeURI(this.diffs[x][1]) + "\n";
      }
      return text.join("").replace(/%20/g, " ");
    };
    module2.exports = diff_match_patch;
    module2.exports["diff_match_patch"] = diff_match_patch;
    module2.exports["DIFF_DELETE"] = DIFF_DELETE;
    module2.exports["DIFF_INSERT"] = DIFF_INSERT;
    module2.exports["DIFF_EQUAL"] = DIFF_EQUAL;
  }
});

// main.ts
var main_exports = {};
__export(main_exports, {
  default: () => TrackedChangesPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian3 = require("obsidian");

// diff.ts
var import_diff_match_patch = __toESM(require_diff_match_patch());
var dmp = new import_diff_match_patch.default();
dmp.Diff_Timeout = 1;
function computeChangeOps(before, after) {
  if (before === after) return [];
  const diffs = dmp.diff_main(before, after, false);
  dmp.diff_cleanupSemantic(diffs);
  const ops = [];
  let oldOffset = 0;
  let pending = null;
  const flush = () => {
    if (pending && (pending.removed.length > 0 || pending.inserted.length > 0)) ops.push(pending);
    pending = null;
  };
  for (const [kind, text] of diffs) {
    if (kind === 0) {
      flush();
      oldOffset += text.length;
      continue;
    }
    if (!pending) pending = { start: oldOffset, end: oldOffset, removed: "", inserted: "" };
    if (kind === -1) {
      pending.removed += text;
      oldOffset += text.length;
      pending.end = oldOffset;
    } else if (kind === 1) {
      pending.inserted += text;
    }
  }
  flush();
  return ops;
}
function validateOp(op) {
  if (!Number.isInteger(op.start) || !Number.isInteger(op.end) || op.start < 0 || op.end < op.start) {
    throw new Error("Invalid change offsets");
  }
  if (typeof op.removed !== "string" || typeof op.inserted !== "string") {
    throw new Error("Invalid change text");
  }
}
function applyChangeOps(before, ops) {
  const parts = [];
  let cursor = 0;
  let previousEnd = 0;
  for (const op of ops) {
    validateOp(op);
    if (op.start < cursor || op.start < previousEnd || op.end > before.length) {
      throw new Error("Overlapping or out-of-range change offsets");
    }
    if (before.slice(op.start, op.end) !== op.removed) {
      throw new Error("Change record does not match its source state");
    }
    parts.push(before.slice(cursor, op.start), op.inserted);
    cursor = op.end;
    previousEnd = op.end;
  }
  parts.push(before.slice(cursor));
  return parts.join("");
}
function validateChangeOps(ops) {
  if (!Array.isArray(ops)) return false;
  let previousEnd = 0;
  for (const op of ops) {
    try {
      validateOp(op);
    } catch {
      return false;
    }
    if (op.start < previousEnd) return false;
    previousEnd = op.end;
  }
  return true;
}

// history-view.ts
var import_obsidian = require("obsidian");

// types.ts
var VIEW_TYPE_TRACKED_CHANGES = "tracked-changes-history";
var DATA_VERSION = 3;
var DEFAULT_DATA = {
  version: DATA_VERSION,
  logFolder: "Tracked Changes",
  legacyLogFolders: [],
  selectedFolders: [],
  excludedFolders: [],
  excludedNotes: [],
  records: {},
  pending: {},
  debounceSeconds: 10,
  maxGroupSeconds: 30,
  minChangedCharacters: 5,
  crossNoteMinCharacters: 40,
  insertionColor: "#43A047",
  deletionColor: "#E53935",
  crossNotePasteColor: "#8E24AA"
};
function isPathInside(path, folder) {
  if (folder === "/" || folder === "") return true;
  return path === folder || path.startsWith(`${folder}/`);
}
function resolveAutoEnrollment(path, selectedFolders, excludedFolders, excludedNotes) {
  if (excludedNotes.includes(path)) return false;
  const depth = (folder) => folder === "/" ? -1 : folder.split("/").length;
  let selectedDepth = -2;
  let excludedDepth = -2;
  for (const folder of selectedFolders) {
    if (isPathInside(path, folder)) selectedDepth = Math.max(selectedDepth, depth(folder));
  }
  for (const folder of excludedFolders) {
    if (isPathInside(path, folder)) excludedDepth = Math.max(excludedDepth, depth(folder));
  }
  return selectedDepth > excludedDepth;
}
function changedCharacterCount(ops) {
  let count = 0;
  for (const op of ops) count += Array.from(op.removed).length + Array.from(op.inserted).length;
  return count;
}
function operationSummary(ops) {
  let added = 0;
  let removed = 0;
  for (const op of ops) {
    added += Array.from(op.inserted).length;
    removed += Array.from(op.removed).length;
  }
  return { added, removed };
}

// log.ts
var LOG_CODE_FENCE = "tracked-change";
function formatTimestamp(value) {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "Unknown date";
  const pad = (n) => String(n).padStart(2, "0");
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? "+" : "\u2212";
  const absolute = Math.abs(offset);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())} ${sign}${pad(Math.floor(absolute / 60))}:${pad(absolute % 60)}`;
}
function logHeader(record) {
  return `# Tracked changes: ${record.sourcePath.replace(/\.md$/i, "")}

Source at enrollment: \`${record.sourcePath.replace(/`/g, "'")}\`  
History ID: \`${record.id}\`  
Created: ${formatTimestamp(record.createdAt)}

This file is append-only. Each machine-readable block contains the exact inserted and removed text; the original document baseline is stored once in the plugin\u2019s data, not repeated here.
`;
}
function serializeEntry(entry) {
  const { added, removed } = operationSummary(entry.ops);
  const operations = entry.ops.length === 1 ? "1 edit operation" : `${entry.ops.length} edit operations`;
  const pasteLines = entry.paste ? `**Entry type:** Cross-note paste  
**Pasted from:** \`${entry.paste.sourcePath.replace(/`/g, "'")}\`  
**Detection:** ${entry.paste.matchedBy === "recent-copy" ? "Recent tracked-note copy" : "Exact tracked-note content match"}  
` : "";
  return `
---

## ${formatTimestamp(entry.at)}

**Source at change:** \`${entry.source.replace(/`/g, "'")}\`  
` + pasteLines + `**Change:** +${added} \u2212${removed} characters \xB7 ${operations}  
**Entry ID:** \`${entry.id}\`

\`\`\`${LOG_CODE_FENCE}
${JSON.stringify(entry)}
\`\`\`
`;
}
function isEntry(value) {
  if (!value || typeof value !== "object") return false;
  const entry = value;
  const paste = entry.paste;
  const validPaste = paste === void 0 || paste !== null && typeof paste === "object" && paste.kind === "cross-note-paste" && (typeof paste.sourceRecordId === "string" || paste.sourceRecordId === null) && typeof paste.sourcePath === "string" && (paste.matchedBy === "recent-copy" || paste.matchedBy === "exact-content");
  return validPaste && entry.v === 1 && typeof entry.id === "string" && entry.id.length > 0 && typeof entry.at === "string" && !Number.isNaN(new Date(entry.at).getTime()) && typeof entry.source === "string" && validateChangeOps(entry.ops);
}
function parseLog(content) {
  const entries = [];
  const errors = [];
  const ids = /* @__PURE__ */ new Set();
  const pattern = /^```tracked-change\s*\n([\s\S]*?)^```\s*$/gm;
  let match;
  while ((match = pattern.exec(content)) !== null) {
    try {
      const parsed = JSON.parse(match[1]);
      if (!isEntry(parsed)) throw new Error("Invalid entry schema");
      if (ids.has(parsed.id)) {
        errors.push(`Duplicate entry ID ${parsed.id} was ignored`);
        continue;
      }
      ids.add(parsed.id);
      entries.push(parsed);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }
  return { entries, errors };
}
function reconstructAt(baseline, entries, throughIndex) {
  let result = baseline;
  for (let index = 0; index <= throughIndex; index++) {
    result = applyChangeOps(result, entries[index].ops);
  }
  return result;
}
function reconstructLatest(baseline, entries) {
  return reconstructAt(baseline, entries, entries.length - 1);
}

// history-view.ts
var TrackedChangesHistoryView = class extends import_obsidian.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.recordId = null;
    this.selectedIndex = -1;
    this.mode = "after";
    this.renderRevision = 0;
    this.visibleDocumentText = "";
  }
  getViewType() {
    return VIEW_TYPE_TRACKED_CHANGES;
  }
  getDisplayText() {
    return "Changes";
  }
  getIcon() {
    return "history";
  }
  getState() {
    return { recordId: this.recordId };
  }
  async setState(state, _result) {
    this.recordId = typeof state.recordId === "string" ? state.recordId : null;
    await this.refresh();
  }
  async setRecord(recordId) {
    this.recordId = recordId;
    this.selectedIndex = -1;
    await this.refresh();
  }
  async onOpen() {
    await this.refresh();
  }
  async refresh() {
    const revision = ++this.renderRevision;
    this.visibleDocumentText = "";
    this.contentEl.empty();
    this.contentEl.addClass("tracked-changes-view");
    this.plugin.applyHighlightColorsTo(this.contentEl);
    if (!this.recordId) {
      this.renderRecordPicker();
      return;
    }
    const loading = this.contentEl.createDiv({ cls: "tracked-changes-empty", text: "Loading history\u2026" });
    try {
      await this.plugin.prepareHistory(this.recordId);
      if (revision !== this.renderRevision) return;
      loading.remove();
      this.renderHistory();
    } catch (error) {
      if (revision !== this.renderRevision) return;
      loading.setText(error instanceof Error ? error.message : String(error));
    }
  }
  renderRecordPicker() {
    this.contentEl.createEl("h3", { text: "Tracked changes" });
    const records = this.plugin.getAllRecords();
    if (records.length === 0) {
      this.contentEl.createDiv({ cls: "tracked-changes-empty", text: "No change logs exist yet." });
      return;
    }
    const select = this.contentEl.createEl("select", { cls: "tracked-changes-record-picker" });
    select.createEl("option", { text: "Choose a source note\u2026", value: "" });
    for (const record of records) {
      select.createEl("option", { text: `${record.sourcePath}${record.deleted ? " (deleted)" : ""}`, value: record.id });
    }
    select.addEventListener("change", () => {
      if (select.value) void this.setRecord(select.value);
    });
  }
  renderHistory() {
    this.visibleDocumentText = "";
    this.contentEl.empty();
    const record = this.recordId ? this.plugin.getRecord(this.recordId) : void 0;
    if (!record) {
      this.renderRecordPicker();
      return;
    }
    const runtime = this.plugin.getRuntime(record.id);
    if (!runtime) throw new Error("History is not loaded.");
    const toolbar = this.contentEl.createDiv({ cls: "tracked-changes-toolbar" });
    const recordSelect = toolbar.createEl("select", { cls: "tracked-changes-record-picker" });
    for (const item of this.plugin.getAllRecords()) {
      const option = recordSelect.createEl("option", {
        text: `${item.sourcePath}${item.deleted ? " (deleted)" : !item.enrolled ? " (not tracked)" : ""}`,
        value: item.id
      });
      if (item.id === record.id) option.selected = true;
    }
    recordSelect.addEventListener("change", () => void this.setRecord(recordSelect.value));
    const sourceButton = toolbar.createEl("button", { text: "Source", title: "Open the current source note" });
    sourceButton.disabled = record.deleted || !this.plugin.fileExists(record.sourcePath);
    sourceButton.addEventListener("click", () => void this.plugin.openFilePath(record.sourcePath));
    const logButton = toolbar.createEl("button", { text: "Change log", title: "Open the append-only Markdown log" });
    logButton.addEventListener("click", () => void this.plugin.openFilePath(record.logPath));
    const refreshButton = toolbar.createEl("button", { attr: { "aria-label": "Refresh history", title: "Refresh history" } });
    (0, import_obsidian.setIcon)(refreshButton, "refresh-cw");
    refreshButton.addEventListener("click", () => void this.refresh());
    const copyButton = toolbar.createEl("button", {
      text: "Copy text",
      title: "Copy the currently displayed document text",
      attr: { type: "button" }
    });
    copyButton.addEventListener("click", () => void this.copyVisibleDocument());
    this.contentEl.createEl("h3", { text: record.sourcePath, cls: "tracked-changes-source-title" });
    const status = record.deleted ? "Source deleted; reconstruction uses retained records." : record.enrolled ? "Tracked" : "Tracking stopped; log retained";
    this.contentEl.createDiv({ cls: "tracked-changes-status", text: status });
    if (runtime.error) {
      this.contentEl.createDiv({ cls: "tracked-changes-error", text: runtime.error });
      return;
    }
    const entries = runtime.entries;
    if (this.selectedIndex < -1 || this.selectedIndex >= entries.length) this.selectedIndex = entries.length - 1;
    if (entries.length === 0) {
      this.contentEl.createDiv({
        cls: "tracked-changes-empty",
        text: "No committed changes yet. The document below is the enrollment baseline. Opening this view flushes any pending edit group."
      });
      this.renderPlainDocument(record.baseline);
      return;
    }
    const navigation = this.contentEl.createDiv({ cls: "tracked-changes-navigation" });
    const previous = navigation.createEl("button", { text: "\u2190 Newer" });
    const timestampSelect = navigation.createEl("select", { cls: "tracked-changes-timestamps" });
    const next = navigation.createEl("button", { text: "Older \u2192" });
    entries.forEach((entry2, index) => {
      const option = timestampSelect.createEl("option", {
        text: `${index + 1}/${entries.length} \xB7 ${formatTimestamp(entry2.at)}${entry2.paste ? " \xB7 Cross-note paste" : ""}`,
        value: String(index)
      });
      option.selected = index === this.selectedIndex;
    });
    previous.disabled = this.selectedIndex >= entries.length - 1;
    next.disabled = this.selectedIndex <= 0;
    previous.addEventListener("click", () => {
      this.selectedIndex = Math.min(entries.length - 1, this.selectedIndex + 1);
      this.renderHistory();
    });
    next.addEventListener("click", () => {
      this.selectedIndex = Math.max(0, this.selectedIndex - 1);
      this.renderHistory();
    });
    timestampSelect.addEventListener("change", () => {
      this.selectedIndex = Number(timestampSelect.value);
      this.renderHistory();
    });
    const modes = this.contentEl.createDiv({ cls: "tracked-changes-modes" });
    for (const [mode, label] of [["after", "After change"], ["before", "Before change"], ["inline", "Inline changes"]]) {
      const button = modes.createEl("button", { text: label, cls: mode === this.mode ? "is-active" : "" });
      button.setAttr("aria-pressed", String(mode === this.mode));
      button.addEventListener("click", () => {
        this.mode = mode;
        this.renderHistory();
      });
    }
    const entry = entries[this.selectedIndex];
    this.contentEl.createDiv({
      cls: "tracked-changes-entry-label",
      text: `${formatTimestamp(entry.at)} \xB7 ${entry.paste ? "Cross-note paste \xB7 " : ""}${entry.ops.length} operation${entry.ops.length === 1 ? "" : "s"}`
    });
    if (entry.paste) {
      const attribution = this.contentEl.createDiv({ cls: "tracked-changes-paste-attribution" });
      attribution.createSpan({ text: `Pasted from: ${entry.paste.sourcePath}` });
      if (entry.paste.sourceRecordId) {
        const source = this.plugin.getRecord(entry.paste.sourceRecordId);
        if (source && !source.deleted && this.plugin.fileExists(source.sourcePath)) {
          const openSource = attribution.createEl("button", { text: "Open source note" });
          openSource.addEventListener("click", () => void this.plugin.openFilePath(source.sourcePath));
        }
      }
    }
    this.contentEl.createDiv({
      cls: "tracked-changes-legend",
      text: this.mode === "inline" ? "Strikethrough text was removed; highlighted inserted text was added." : "The complete reconstructed source is shown with the selected entry highlighted."
    });
    try {
      const before = reconstructAt(record.baseline, entries, this.selectedIndex - 1);
      this.renderDiffDocument(before, entry);
    } catch (error) {
      this.contentEl.createDiv({
        cls: "tracked-changes-error",
        text: `Cannot reconstruct this entry: ${error instanceof Error ? error.message : String(error)}`
      });
    }
  }
  renderPlainDocument(text) {
    this.visibleDocumentText = text;
    const pre = this.contentEl.createEl("pre", { cls: "tracked-changes-document" });
    pre.appendChild(activeDocument.createTextNode(text));
  }
  renderDiffDocument(before, entry) {
    const parts = [];
    const pre = this.contentEl.createEl("pre", { cls: "tracked-changes-document" });
    const append = (text, cls) => {
      if (!text) return;
      parts.push(text);
      if (cls) pre.createSpan({ text, cls });
      else pre.appendChild(activeDocument.createTextNode(text));
    };
    let cursor = 0;
    for (const op of entry.ops) {
      if (before.slice(op.start, op.end) !== op.removed) throw new Error("Removed text does not match the reconstructed state");
      append(before.slice(cursor, op.start));
      if (this.mode !== "after") append(op.removed, "tracked-changes-removed");
      if (this.mode !== "before") append(op.inserted, entry.paste ? "tracked-changes-cross-note-paste" : "tracked-changes-inserted");
      cursor = op.end;
    }
    append(before.slice(cursor));
    this.visibleDocumentText = parts.join("");
  }
  async copyVisibleDocument() {
    if (!this.visibleDocumentText) {
      new import_obsidian.Notice("Tracked Changes: there is no document text to copy.");
      return;
    }
    try {
      await activeWindow.navigator.clipboard.writeText(this.visibleDocumentText);
      new import_obsidian.Notice("Tracked Changes: visible document text copied.");
    } catch (error) {
      console.error("Tracked Changes: clipboard copy failed", error);
      new import_obsidian.Notice("Tracked Changes: could not access the clipboard. Select the document text and copy it manually.", 8e3);
    }
  }
};

// settings.ts
var import_obsidian2 = require("obsidian");
var TrackedChangesSettingTab = class extends import_obsidian2.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  /** Obsidian 1.13+ renders these definitions and includes them in settings search. */
  getSettingDefinitions() {
    this.containerEl.addClass("tracked-changes-settings");
    const refresh = () => {
      if ((0, import_obsidian2.requireApiVersion)("1.13.0")) this.update();
    };
    return [
      {
        type: "group",
        heading: "Notes and folders",
        items: [
          {
            name: "Selection actions",
            desc: "Checked: all current descendants tracked. Dash: partially tracked. Empty: not tracked. Already enrolled notes stay tracked if moved elsewhere.",
            render: (setting) => this.renderSelectionActions(setting, refresh)
          },
          {
            name: "Vault contents",
            searchable: false,
            render: (setting) => this.renderTree(setting.settingEl)
          }
        ]
      },
      {
        type: "group",
        heading: "Edit grouping",
        items: [
          {
            name: "Inactivity delay",
            desc: "Commit a group after this many seconds without another captured edit.",
            control: { type: "slider", key: "debounceSeconds", min: 1, max: 60, step: 1 }
          },
          {
            name: "Maximum group duration",
            desc: "Commit during continuous editing when the group reaches this age.",
            control: { type: "slider", key: "maxGroupSeconds", min: 5, max: 300, step: 5 }
          },
          {
            name: "Minimum changed characters",
            desc: "Inserted plus deleted characters. Smaller idle groups remain pending until more edits or a boundary flush.",
            control: { type: "slider", key: "minChangedCharacters", min: 0, max: 100, step: 1 }
          },
          {
            name: "Pending changes",
            desc: "Force every pending group into its append-only log, including groups below the character threshold.",
            action: () => {
              void this.plugin.flushAllPending(true).then(refresh);
            }
          }
        ]
      },
      {
        type: "group",
        heading: "Cross-note pastes",
        items: [
          {
            name: "Minimum pasted-text length",
            desc: "Minimum characters used to classify a cross-note paste. Shorter pastes are still logged normally with insertion highlighting.",
            control: {
              type: "number",
              key: "crossNoteMinCharacters",
              min: 20,
              step: 1,
              validate: (value) => Number.isInteger(value) && value >= 20 ? void 0 : "Enter a whole number of 20 or greater."
            }
          }
        ]
      },
      {
        type: "group",
        heading: "Highlight colors",
        items: [
          {
            name: "Insertion",
            desc: "Background color for inserted text in the Changes window.",
            control: { type: "color", key: "insertionColor" }
          },
          {
            name: "Deletion",
            desc: "Background color for removed text in the Changes window.",
            control: { type: "color", key: "deletionColor" }
          },
          {
            name: "Cross-note paste",
            desc: "Separate background color for detected pastes from another tracked note.",
            control: { type: "color", key: "crossNotePasteColor" }
          }
        ]
      },
      {
        type: "group",
        heading: "Storage",
        items: [
          {
            name: "Tracked Changes folder",
            searchable: false,
            render: (setting) => this.renderStorageSetting(setting, refresh)
          }
        ]
      },
      {
        type: "group",
        heading: "History logs",
        items: this.plugin.getAllRecords().length === 0 ? [{
          name: "History logs",
          searchable: false,
          render: (setting) => {
            setting.settingEl.createEl("p", { text: "No history logs yet.", cls: "tracked-changes-description" });
          }
        }] : this.plugin.getAllRecords().map((record) => ({
          name: record.sourcePath,
          searchable: false,
          render: (setting) => this.renderHistoryRecord(setting, record, refresh)
        }))
      }
    ];
  }
  getControlValue(key) {
    switch (key) {
      case "debounceSeconds":
        return this.plugin.data.debounceSeconds;
      case "maxGroupSeconds":
        return this.plugin.data.maxGroupSeconds;
      case "minChangedCharacters":
        return this.plugin.data.minChangedCharacters;
      case "crossNoteMinCharacters":
        return this.plugin.data.crossNoteMinCharacters;
      case "insertionColor":
        return this.plugin.data.insertionColor;
      case "deletionColor":
        return this.plugin.data.deletionColor;
      case "crossNotePasteColor":
        return this.plugin.data.crossNotePasteColor;
      default:
        return void 0;
    }
  }
  async setControlValue(key, value) {
    switch (key) {
      case "debounceSeconds":
      case "maxGroupSeconds":
      case "minChangedCharacters":
        await this.plugin.updateGrouping(key, Number(value));
        return;
      case "crossNoteMinCharacters":
        await this.plugin.updateCrossNoteMinCharacters(Number(value));
        return;
      case "insertionColor":
      case "deletionColor":
      case "crossNotePasteColor":
        await this.plugin.updateHighlightColor(key, String(value));
        return;
      default:
        throw new Error(`Unknown Tracked Changes setting: ${key}`);
    }
  }
  /** Fallback for Obsidian versions before 1.13; newer versions use getSettingDefinitions(). */
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("tracked-changes-settings");
    containerEl.createEl("p", {
      text: "Select individual notes or folders. Folder selection is recursive; deselect any note or subfolder to create an explicit exclusion. A dash means partial selection.",
      cls: "tracked-changes-description"
    });
    new import_obsidian2.Setting(containerEl).setName("Notes and folders").setHeading();
    this.renderSelectionActions(new import_obsidian2.Setting(containerEl), () => this.display());
    this.renderTree(containerEl);
    new import_obsidian2.Setting(containerEl).setName("Edit grouping").setHeading();
    new import_obsidian2.Setting(containerEl).setName("Inactivity delay").setDesc("Commit a group after this many seconds without another captured edit.").addSlider(
      (slider) => slider.setLimits(1, 60, 1).setValue(this.plugin.data.debounceSeconds).onChange((value) => void this.plugin.updateGrouping("debounceSeconds", value))
    );
    new import_obsidian2.Setting(containerEl).setName("Maximum group duration").setDesc("Commit during continuous editing when the group reaches this age.").addSlider(
      (slider) => slider.setLimits(5, 300, 5).setValue(this.plugin.data.maxGroupSeconds).onChange((value) => void this.plugin.updateGrouping("maxGroupSeconds", value))
    );
    new import_obsidian2.Setting(containerEl).setName("Minimum changed characters").setDesc("Inserted plus deleted characters. Smaller idle groups remain pending until more edits or a boundary flush.").addSlider(
      (slider) => slider.setLimits(0, 100, 1).setValue(this.plugin.data.minChangedCharacters).onChange((value) => void this.plugin.updateGrouping("minChangedCharacters", value))
    );
    new import_obsidian2.Setting(containerEl).setName("Pending changes").setDesc("Force every pending group into its append-only log, including groups below the character threshold.").addButton(
      (button) => button.setButtonText("Flush now").onClick(() => void this.plugin.flushAllPending(true).then(() => this.display()))
    );
    new import_obsidian2.Setting(containerEl).setName("Cross-note pastes").setHeading();
    let minimumMatch = String(this.plugin.data.crossNoteMinCharacters);
    new import_obsidian2.Setting(containerEl).setName("Minimum pasted-text length").setDesc(
      "Minimum characters used to classify a cross-note paste. The minimum is 20 because shorter fragments could produce many accidental matches. Higher values reduce sensitivity; shorter cross-note pastes are still logged normally with insertion highlighting."
    ).addText((text) => {
      text.inputEl.type = "number";
      text.inputEl.min = "20";
      text.inputEl.step = "1";
      text.setValue(minimumMatch).onChange((value) => {
        minimumMatch = value;
      });
    }).addButton(
      (button) => button.setButtonText("Apply").onClick(async () => {
        await this.plugin.updateCrossNoteMinCharacters(Number(minimumMatch));
        this.display();
      })
    );
    new import_obsidian2.Setting(containerEl).setName("Highlight colors").setHeading();
    const colors = [
      ["Insertion", "insertionColor", "Background color for inserted text in the Changes window."],
      ["Deletion", "deletionColor", "Background color for removed text in the Changes window."],
      ["Cross-note paste", "crossNotePasteColor", "Separate background color for detected pastes from another tracked note."]
    ];
    for (const [name, key, description] of colors) {
      new import_obsidian2.Setting(containerEl).setName(name).setDesc(description).addText((text) => {
        text.inputEl.type = "color";
        text.inputEl.setAttr("aria-label", `${name} highlight color`);
        text.setValue(this.plugin.data[key]).onChange((value) => void this.plugin.updateHighlightColor(key, value));
      });
    }
    new import_obsidian2.Setting(containerEl).setName("Storage").setHeading();
    this.renderStorageSetting(new import_obsidian2.Setting(containerEl), () => this.display());
    new import_obsidian2.Setting(containerEl).setName("History logs").setHeading();
    const records = this.plugin.getAllRecords();
    if (records.length === 0) containerEl.createEl("p", { text: "No history logs yet.", cls: "tracked-changes-description" });
    for (const record of records) this.renderHistoryRecord(new import_obsidian2.Setting(containerEl), record, () => this.display());
  }
  renderSelectionActions(setting, refresh) {
    setting.addButton(
      (button) => button.setButtonText("Track active note").onClick(async () => {
        await this.plugin.trackActiveNote();
        refresh();
      })
    ).addButton((button) => button.setButtonText("Refresh tree").onClick(refresh));
  }
  renderStorageSetting(setting, refresh) {
    let folderValue = this.plugin.data.logFolder;
    setting.setDesc("Existing logs are copied to the new folder before the association is updated. The old folder remains protected from tracking.").addText(
      (text) => text.setValue(folderValue).onChange((value) => {
        folderValue = value;
      })
    ).addButton(
      (button) => button.setButtonText("Apply and migrate").onClick(async () => {
        await this.plugin.changeLogFolder(folderValue);
        refresh();
      })
    );
  }
  renderHistoryRecord(setting, record, refresh) {
    const state = record.deleted ? "Deleted source" : record.enrolled ? "Tracked" : "Tracking stopped";
    const runtime = this.plugin.getRuntime(record.id);
    setting.setDesc(`${state} \xB7 ${record.logPath}${runtime?.error ? ` \xB7 ${runtime.error}` : ""}`).addButton((button) => button.setButtonText("Open history").onClick(() => void this.plugin.openHistory(record.id))).addExtraButton(
      (button) => button.setIcon("file-text").setTooltip("Open change log").onClick(() => void this.plugin.openFilePath(record.logPath))
    ).addButton(
      (button) => button.setButtonText("Delete").setClass("tracked-changes-delete").onClick(() => this.plugin.confirmDeleteHistory(record.id, refresh))
    );
  }
  renderTree(host) {
    for (const child of Array.from(host.children)) {
      if (child.classList.contains("tracked-changes-tree")) child.remove();
    }
    const treeHost = host.createDiv({ cls: "tracked-changes-tree" });
    const renderFolder = (folder, depth, parent) => {
      if (this.plugin.isLogPath(folder.path)) return;
      const row = parent.createDiv({ cls: "tracked-changes-tree-row" });
      row.style.setProperty("--tracked-changes-depth", String(depth));
      const toggle = row.createEl("button", {
        cls: "tracked-changes-tree-toggle",
        attr: { type: "button", "aria-label": `Expand ${folder.path}` }
      });
      (0, import_obsidian2.setIcon)(toggle, "chevron-right");
      const checkbox = row.createEl("input", { attr: { type: "checkbox", "aria-label": `Track folder ${folder.path}` } });
      const state = this.plugin.getFolderSelectionState(folder);
      checkbox.checked = state === "checked";
      checkbox.indeterminate = state === "partial";
      row.createSpan({ text: folder.path === "/" ? "Vault root" : folder.name, cls: "tracked-changes-folder-name" });
      const children = parent.createDiv({ cls: "tracked-changes-tree-children is-collapsed" });
      let expanded = folder.path === "/";
      const setExpanded = (value) => {
        expanded = value;
        children.toggleClass("is-collapsed", !expanded);
        (0, import_obsidian2.setIcon)(toggle, expanded ? "chevron-down" : "chevron-right");
        toggle.setAttr("aria-expanded", String(expanded));
      };
      setExpanded(expanded);
      toggle.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        setExpanded(!expanded);
      });
      checkbox.addEventListener("change", () => {
        checkbox.disabled = true;
        const action = state === "empty" ? this.plugin.trackFolder(folder.path) : this.plugin.untrackFolder(folder.path);
        void action.finally(() => this.refreshSettings());
      });
      const sorted = [...folder.children].sort((a, b) => {
        if (a instanceof import_obsidian2.TFolder && b instanceof import_obsidian2.TFile) return -1;
        if (a instanceof import_obsidian2.TFile && b instanceof import_obsidian2.TFolder) return 1;
        return a.name.localeCompare(b.name);
      });
      for (const child of sorted) {
        if (child instanceof import_obsidian2.TFolder) renderFolder(child, depth + 1, children);
        else if (child instanceof import_obsidian2.TFile && child.extension.toLowerCase() === "md" && !this.plugin.isLogPath(child.path)) {
          this.renderFile(child, depth + 1, children);
        }
      }
    };
    renderFolder(this.app.vault.getRoot(), 0, treeHost);
    return () => treeHost.remove();
  }
  renderFile(file, depth, parent) {
    const row = parent.createDiv({ cls: "tracked-changes-tree-row tracked-changes-file-row" });
    row.style.setProperty("--tracked-changes-depth", String(depth));
    row.createSpan({ cls: "tracked-changes-tree-spacer" });
    const checkbox = row.createEl("input", { attr: { type: "checkbox", "aria-label": `Track note ${file.path}` } });
    checkbox.checked = this.plugin.isEnrolledPath(file.path);
    row.createSpan({ text: file.name, cls: "tracked-changes-file-name" });
    checkbox.addEventListener("change", () => {
      checkbox.disabled = true;
      const action = checkbox.checked ? this.plugin.trackNote(file.path) : this.plugin.untrackNote(file.path);
      void action.finally(() => this.refreshSettings());
    });
  }
  refreshFromPlugin() {
    this.refreshSettings();
  }
  refreshSettings() {
    if ((0, import_obsidian2.requireApiVersion)("1.13.0")) this.update();
    else this.display();
  }
};

// main.ts
function uniqueId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}
function nowIso() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
function replacePathPrefix(path, oldPrefix, newPrefix) {
  if (!isPathInside(path, oldPrefix)) return path;
  if (oldPrefix === "/" || oldPrefix === "") return newPrefix === "/" ? path : `${newPrefix}/${path}`;
  return newPrefix === "/" ? path.slice(oldPrefix.length + 1) : `${newPrefix}${path.slice(oldPrefix.length)}`;
}
function parentPath(path) {
  const index = path.lastIndexOf("/");
  return index < 0 ? "" : path.slice(0, index);
}
function fileName(path) {
  return path.slice(path.lastIndexOf("/") + 1);
}
function safeLogBase(sourcePath) {
  const extensionless = fileName(sourcePath).replace(/\.md$/i, "");
  return (extensionless.replace(/[\\/#^[\]|:<>"?*]/g, "-").replace(/[. ]+$/g, "").slice(0, 80) || "note").trim();
}
function hasRecordIdSuffix(path, id) {
  const name = fileName(path).toLowerCase();
  return name.endsWith(`--${id.slice(0, 8).toLowerCase()}.md`) || name.endsWith(`--${id.toLowerCase()}.md`);
}
function validColor(value, fallback) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value.toUpperCase() : fallback;
}
var TrackedChangesPlugin = class extends import_obsidian3.Plugin {
  constructor() {
    super(...arguments);
    this.data = structuredClone(DEFAULT_DATA);
    this.runtimes = /* @__PURE__ */ new Map();
    this.pathIndex = /* @__PURE__ */ new Map();
    this.queues = /* @__PURE__ */ new Map();
    this.saveChain = Promise.resolve();
    this.persistTimer = null;
    this.transientLogPaths = /* @__PURE__ */ new Set();
    this.expectedLogRenames = /* @__PURE__ */ new Map();
    this.recentCopy = null;
    this.ready = false;
    this.unloading = false;
    this.settingsTab = null;
  }
  async onload() {
    await this.loadPluginData();
    this.applyHighlightColors();
    this.register(() => this.removeHighlightColors());
    this.registerView(VIEW_TYPE_TRACKED_CHANGES, (leaf) => new TrackedChangesHistoryView(leaf, this));
    this.settingsTab = new TrackedChangesSettingTab(this.app, this);
    this.addSettingTab(this.settingsTab);
    this.register(() => {
      this.settingsTab = null;
    });
    this.addRibbonIcon("history", "Open tracked-change history", () => void this.openActiveOrChooseHistory());
    this.addCommand({ id: "track-active-note", name: "Track active note", callback: () => void this.trackActiveNote() });
    this.addCommand({ id: "untrack-active-note", name: "Stop tracking active note", callback: () => void this.untrackActiveNote() });
    this.addCommand({
      id: "open-active-history",
      name: "Open history for active note",
      callback: () => void this.openActiveHistory()
    });
    this.addCommand({ id: "choose-history", name: "Choose a change history to open", callback: () => this.openHistoryPicker() });
    this.addCommand({
      id: "flush-pending",
      name: "Flush all pending changes",
      callback: () => void this.flushAllPending(true).then(() => new import_obsidian3.Notice("Tracked Changes: pending changes flushed."))
    });
    this.registerEvent(
      this.app.workspace.on("editor-change", (editor, info) => {
        const file = info.file;
        if (file && this.ready && !this.unloading) this.captureEditorContent(file, editor.getValue());
      })
    );
    this.registerDomEvent(activeDocument, "copy", (event) => {
      if (!this.ready || this.unloading) return;
      const file = this.app.workspace.getActiveFile();
      if (!file) return;
      const id = this.pathIndex.get(file.path);
      if (!id) return;
      const view = this.app.workspace.getActiveViewOfType(import_obsidian3.MarkdownView);
      const text = (view?.editor.getSelection() || window.getSelection()?.toString() || event.clipboardData?.getData("text/plain") || "").trim();
      if (text) this.recentCopy = { sourceRecordId: id, text, at: Date.now() };
    });
    this.registerEvent(
      this.app.workspace.on("editor-paste", (event, _editor, info) => {
        if (event.defaultPrevented) return;
        if (!this.ready || this.unloading || !info.file) return;
        const text = event.clipboardData?.getData("text/plain") ?? "";
        this.handlePotentialCrossNotePaste(info.file, text);
      })
    );
    this.registerEvent(
      this.app.vault.on("modify", (file) => {
        if (file instanceof import_obsidian3.TFile && this.ready && !this.unloading) void this.captureFromVault(file);
      })
    );
    this.registerEvent(
      this.app.vault.on("create", (file) => {
        if (file instanceof import_obsidian3.TFile && this.ready && !this.unloading) void this.onFileCreated(file);
      })
    );
    this.registerEvent(
      this.app.vault.on("delete", (file) => {
        if (this.ready && !this.unloading) void this.onPathDeleted(file);
      })
    );
    this.registerEvent(
      this.app.vault.on("rename", (file, oldPath) => {
        if (this.ready && !this.unloading) void this.onPathRenamed(file, oldPath);
      })
    );
    this.registerEvent(
      this.app.workspace.on("file-menu", (menu, file) => {
        if (!(file instanceof import_obsidian3.TFile) || file.extension.toLowerCase() !== "md" || this.isLogPath(file.path)) return;
        menu.addItem((item) => {
          const enrolled = this.isEnrolledPath(file.path);
          item.setTitle(enrolled ? "Stop tracking changes" : "Track changes").setIcon(enrolled ? "x" : "history").onClick(() => void (enrolled ? this.untrackNote(file.path) : this.trackNote(file.path)));
        });
        if (this.isEnrolledPath(file.path)) {
          menu.addItem((item) => item.setTitle("Open tracked-change history").setIcon("history").onClick(() => void this.openActiveOrRecord(file)));
        }
      })
    );
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", () => {
        if (this.ready && !this.unloading) void this.flushAllPending(true);
      })
    );
    this.registerDomEvent(window, "beforeunload", () => {
      void this.flushAllPending(true);
    });
    this.app.workspace.onLayoutReady(() => void this.initialize());
  }
  onunload() {
    this.unloading = true;
    for (const runtime of this.runtimes.values()) this.clearTimers(runtime);
    if (this.persistTimer !== null) window.clearTimeout(this.persistTimer);
    void this.flushAllPending(true);
    void this.savePluginData();
  }
  async loadPluginData() {
    const raw = await this.loadData();
    this.data = {
      ...structuredClone(DEFAULT_DATA),
      ...raw,
      version: DATA_VERSION,
      legacyLogFolders: Array.isArray(raw?.legacyLogFolders) ? raw.legacyLogFolders : [],
      selectedFolders: Array.isArray(raw?.selectedFolders) ? raw.selectedFolders : [],
      excludedFolders: Array.isArray(raw?.excludedFolders) ? raw.excludedFolders : [],
      excludedNotes: Array.isArray(raw?.excludedNotes) ? raw.excludedNotes : [],
      records: raw?.records && typeof raw.records === "object" ? raw.records : {},
      pending: raw?.pending && typeof raw.pending === "object" ? raw.pending : {}
    };
    this.data.logFolder = this.validateStoredLogFolder(this.data.logFolder);
    this.data.debounceSeconds = Number.isFinite(this.data.debounceSeconds) ? Math.max(1, this.data.debounceSeconds) : 10;
    this.data.maxGroupSeconds = Number.isFinite(this.data.maxGroupSeconds) ? Math.max(1, this.data.maxGroupSeconds) : 30;
    this.data.minChangedCharacters = Number.isFinite(this.data.minChangedCharacters) ? Math.max(0, this.data.minChangedCharacters) : 5;
    this.data.crossNoteMinCharacters = Number.isFinite(this.data.crossNoteMinCharacters) ? Math.max(20, Math.floor(this.data.crossNoteMinCharacters)) : 40;
    this.data.insertionColor = validColor(this.data.insertionColor, DEFAULT_DATA.insertionColor);
    this.data.deletionColor = validColor(this.data.deletionColor, DEFAULT_DATA.deletionColor);
    this.data.crossNotePasteColor = validColor(this.data.crossNotePasteColor, DEFAULT_DATA.crossNotePasteColor);
    this.data.selectedFolders = this.data.selectedFolders.filter((path) => !this.isLogPath(path));
    this.data.excludedNotes = this.data.excludedNotes.filter((path) => !this.isLogPath(path));
    for (const [id, record] of Object.entries(this.data.records)) {
      record.id = id;
      record.enrolled = Boolean(record.enrolled);
      record.deleted = Boolean(record.deleted);
      record.customLogName = typeof record.customLogName === "boolean" ? record.customLogName : !hasRecordIdSuffix(record.logPath, id);
    }
  }
  validateStoredLogFolder(value) {
    if (typeof value !== "string" || !value.trim() || value === "/" || value.startsWith("/")) return DEFAULT_DATA.logFolder;
    if (value.replace(/\\/g, "/").split("/").some((part) => part === ".." || part === ".")) return DEFAULT_DATA.logFolder;
    return (0, import_obsidian3.normalizePath)(value);
  }
  savePluginData() {
    this.saveChain = this.saveChain.catch((error) => console.error("Tracked Changes: previous settings save failed", error)).then(() => this.saveData(this.data));
    return this.saveChain;
  }
  schedulePersist() {
    if (this.persistTimer !== null) window.clearTimeout(this.persistTimer);
    this.persistTimer = window.setTimeout(() => {
      this.persistTimer = null;
      void this.savePluginData();
    }, 200);
  }
  async initialize() {
    try {
      await this.ensureFolder(this.data.logFolder);
      for (const record of Object.values(this.data.records)) {
        if (record.enrolled && !record.deleted && !this.isLogPath(record.sourcePath)) this.pathIndex.set(record.sourcePath, record.id);
        await this.loadRuntime(record, false);
      }
      this.ready = true;
      for (const record of Object.values(this.data.records)) {
        if (!record.customLogName) await this.renameLogForSource(record, false);
      }
      for (const file of this.app.vault.getMarkdownFiles()) {
        if (!this.pathIndex.has(file.path) && this.shouldAutoTrack(file.path)) await this.enrollFile(file);
      }
      for (const record of Object.values(this.data.records)) {
        const runtime = this.runtimes.get(record.id);
        if (!runtime) continue;
        if (record.enrolled && !record.deleted) {
          const file = this.getMarkdownFile(record.sourcePath);
          if (!file) {
            record.enrolled = false;
            record.deleted = true;
            this.pathIndex.delete(record.sourcePath);
          } else {
            const content = await this.app.vault.read(file);
            if (content !== runtime.currentContent) this.captureContent(record.id, content, new Date(file.stat.mtime).toISOString());
          }
        }
        await this.enqueue(record.id, async () => {
          if (record.deleted && this.data.pending[record.id]) await this.commitPending(record.id, true);
          else await this.recoverPending(record.id);
        });
      }
      await this.savePluginData();
    } catch (error) {
      console.error("Tracked Changes: initialization failed", error);
      new import_obsidian3.Notice(`Tracked Changes could not initialize: ${error instanceof Error ? error.message : String(error)}`, 1e4);
    }
  }
  async loadRuntime(record, reconcile = true) {
    let entries = [];
    let error = null;
    let logFile = this.app.vault.getAbstractFileByPath(record.logPath);
    let sourceFile = this.getMarkdownFile(record.sourcePath);
    if (!(logFile instanceof import_obsidian3.TFile)) {
      if (record.enrolled && !record.deleted && sourceFile) {
        record.baseline = await this.app.vault.read(sourceFile);
        record.baselineAt = nowIso();
        delete this.data.pending[record.id];
        await this.createLog(record);
        logFile = this.app.vault.getAbstractFileByPath(record.logPath);
        new import_obsidian3.Notice(`Tracked Changes: ${record.logPath} was missing. A new history was started from the current source; the old entries could not be recovered.`, 1e4);
      } else {
        error = `Log file is missing: ${record.logPath}`;
      }
    }
    if (logFile instanceof import_obsidian3.TFile) {
      const parsed = parseLog(await this.app.vault.read(logFile));
      entries = parsed.entries;
      if (parsed.errors.length > 0) error = `Log contains invalid records: ${parsed.errors.join("; ")}`;
    }
    let committed = record.baseline;
    try {
      committed = reconstructLatest(record.baseline, entries);
    } catch (reconstructionError) {
      error = `History reconstruction failed: ${reconstructionError instanceof Error ? reconstructionError.message : String(reconstructionError)}`;
    }
    let current = committed;
    const pending = this.data.pending[record.id];
    if (pending) {
      if (entries.some((entry) => entry.id === pending.id)) {
        delete this.data.pending[record.id];
      } else {
        try {
          current = applyChangeOps(committed, pending.ops);
        } catch (pendingError) {
          error = `Pending recovery failed: ${pendingError instanceof Error ? pendingError.message : String(pendingError)}`;
        }
      }
    }
    this.runtimes.set(record.id, {
      committedContent: committed,
      currentContent: current,
      entries,
      latestEditAt: pending?.lastAt ?? null,
      editSequence: 0,
      error,
      debounceTimer: null,
      maxTimer: null,
      pendingPaste: null
    });
    if (reconcile && record.enrolled && !record.deleted && sourceFile) {
      const content = await this.app.vault.read(sourceFile);
      if (content !== current) this.captureContent(record.id, content, new Date(sourceFile.stat.mtime).toISOString());
    }
  }
  /* ------------------------ cross-note paste capture ------------------------ */
  handlePotentialCrossNotePaste(file, clipboardText) {
    const targetId = this.pathIndex.get(file.path);
    const targetRuntime = targetId ? this.runtimes.get(targetId) : void 0;
    const needle = clipboardText.trim();
    if (!targetId || !targetRuntime || targetRuntime.error) return;
    if (Array.from(needle).length < this.data.crossNoteMinCharacters) return;
    let origin = null;
    const recent = this.recentCopy;
    if (recent && Date.now() - recent.at <= 30 * 60 * 1e3 && recent.text === needle && recent.sourceRecordId !== targetId) {
      const source = this.data.records[recent.sourceRecordId];
      if (source && this.pathIndex.get(source.sourcePath) === source.id) {
        origin = {
          kind: "cross-note-paste",
          sourceRecordId: source.id,
          sourcePath: source.sourcePath,
          matchedBy: "recent-copy"
        };
      }
    }
    if (!origin) {
      const candidates = [];
      const seen = /* @__PURE__ */ new Set();
      for (const [, sourceId] of this.pathIndex) {
        if (sourceId === targetId || seen.has(sourceId)) continue;
        seen.add(sourceId);
        const source = this.data.records[sourceId];
        const runtime = this.runtimes.get(sourceId);
        if (source && runtime && !runtime.error && runtime.currentContent.includes(needle)) candidates.push(source);
      }
      if (candidates.length > 0) {
        const first = candidates[0];
        const names = candidates.slice(0, 3).map((record) => record.sourcePath);
        const suffix = candidates.length > 3 ? ` and ${candidates.length - 3} more` : "";
        origin = {
          kind: "cross-note-paste",
          sourceRecordId: candidates.length === 1 ? first.id : null,
          sourcePath: candidates.length === 1 ? first.sourcePath : `Multiple tracked notes: ${names.join(", ")}${suffix}`,
          matchedBy: "exact-content"
        };
      }
    }
    if (!origin) return;
    targetRuntime.pendingPaste = { origin, at: nowIso() };
    void this.enqueue(targetId, () => this.commitPending(targetId, true));
  }
  /* ------------------------------ capture ------------------------------ */
  captureEditorContent(file, content) {
    if (file.extension.toLowerCase() !== "md" || this.isLogPath(file.path)) return;
    const id = this.pathIndex.get(file.path);
    if (!id) return;
    this.captureContent(id, content, nowIso());
  }
  async captureFromVault(file) {
    if (file.extension.toLowerCase() !== "md" || this.isLogPath(file.path)) return;
    const id = this.pathIndex.get(file.path);
    const runtime = id ? this.runtimes.get(id) : void 0;
    if (!id || !runtime) return;
    const sequence = runtime.editSequence;
    try {
      const content = await this.app.vault.read(file);
      if (runtime.editSequence !== sequence) return;
      this.captureContent(id, content, new Date(file.stat.mtime).toISOString());
    } catch (error) {
      console.error(`Tracked Changes: failed to read ${file.path}`, error);
    }
  }
  captureContent(id, content, at) {
    const runtime = this.runtimes.get(id);
    if (!runtime || runtime.error) return;
    runtime.editSequence++;
    if (runtime.currentContent === content) return;
    runtime.currentContent = content;
    runtime.latestEditAt = at;
    void this.enqueue(id, () => this.updatePending(id));
  }
  async updatePending(id) {
    const runtime = this.runtimes.get(id);
    const record = this.data.records[id];
    if (!runtime || !record || runtime.error || !record.enrolled || record.deleted) return;
    let existing = this.data.pending[id];
    if (runtime.pendingPaste && existing) {
      await this.commitPending(id, true);
      if (this.data.pending[id]) return;
      existing = void 0;
    }
    if (runtime.currentContent === runtime.committedContent) {
      delete this.data.pending[id];
      runtime.pendingPaste = null;
      this.clearTimers(runtime);
      this.schedulePersist();
      return;
    }
    const paste = runtime.pendingPaste;
    const at = paste?.at ?? runtime.latestEditAt ?? nowIso();
    const pending = {
      id: existing?.id ?? uniqueId(),
      firstAt: existing?.firstAt ?? at,
      lastAt: at,
      ops: computeChangeOps(runtime.committedContent, runtime.currentContent),
      paste: paste?.origin ?? existing?.paste
    };
    this.data.pending[id] = pending;
    if (paste) runtime.pendingPaste = null;
    this.scheduleTimers(id, runtime, pending);
    this.schedulePersist();
    if (paste) void this.enqueue(id, () => this.commitPending(id, true));
  }
  scheduleTimers(id, runtime, pending) {
    if (runtime.debounceTimer !== null) window.clearTimeout(runtime.debounceTimer);
    runtime.debounceTimer = window.setTimeout(() => {
      runtime.debounceTimer = null;
      void this.enqueue(id, () => this.commitPending(id, false));
    }, this.data.debounceSeconds * 1e3);
    if (runtime.maxTimer !== null) window.clearTimeout(runtime.maxTimer);
    const deadline = new Date(pending.firstAt).getTime() + this.data.maxGroupSeconds * 1e3;
    runtime.maxTimer = window.setTimeout(() => {
      runtime.maxTimer = null;
      void this.enqueue(id, () => this.commitPending(id, false));
    }, Math.max(0, deadline - Date.now()));
  }
  clearTimers(runtime) {
    if (runtime.debounceTimer !== null) window.clearTimeout(runtime.debounceTimer);
    if (runtime.maxTimer !== null) window.clearTimeout(runtime.maxTimer);
    runtime.debounceTimer = null;
    runtime.maxTimer = null;
  }
  async recoverPending(id) {
    const pending = this.data.pending[id];
    const runtime = this.runtimes.get(id);
    if (!pending || !runtime || runtime.error) return;
    if (pending.paste) {
      await this.commitPending(id, true);
      return;
    }
    const idleFor = Date.now() - new Date(pending.lastAt).getTime();
    const age = Date.now() - new Date(pending.firstAt).getTime();
    if (idleFor >= this.data.debounceSeconds * 1e3 || age >= this.data.maxGroupSeconds * 1e3) {
      await this.commitPending(id, false);
    } else {
      this.scheduleTimers(id, runtime, pending);
    }
  }
  async commitPending(id, force) {
    const runtime = this.runtimes.get(id);
    const record = this.data.records[id];
    const pending = this.data.pending[id];
    if (!runtime || !record || !pending || runtime.error) return;
    if (!force && changedCharacterCount(pending.ops) < this.data.minChangedCharacters) {
      this.clearTimers(runtime);
      await this.savePluginData();
      return;
    }
    const entry = {
      v: 1,
      id: pending.id,
      at: pending.lastAt,
      source: record.sourcePath,
      ops: pending.ops,
      paste: pending.paste
    };
    await this.appendEntry(record, runtime, entry);
    const nextCommitted = applyChangeOps(runtime.committedContent, pending.ops);
    runtime.committedContent = nextCommitted;
    if (!runtime.entries.some((item) => item.id === entry.id)) runtime.entries.push(entry);
    delete this.data.pending[id];
    this.clearTimers(runtime);
    await this.savePluginData();
  }
  async appendEntry(record, runtime, entry) {
    const existing = this.app.vault.getAbstractFileByPath(record.logPath);
    if (!(existing instanceof import_obsidian3.TFile)) {
      throw new Error(`Change log ${record.logPath} is missing. Reload the plugin to safely rebase an active note.`);
    }
    if (runtime.entries.some((item) => item.id === entry.id)) return;
    const onDisk = parseLog(await this.app.vault.read(existing));
    if (onDisk.entries.some((item) => item.id === entry.id)) return;
    await this.app.vault.append(existing, serializeEntry(entry));
  }
  enqueue(id, task) {
    const previous = this.queues.get(id) ?? Promise.resolve();
    const result = previous.catch(() => void 0).then(task);
    this.queues.set(
      id,
      result.then(
        () => void 0,
        (error) => {
          console.error(`Tracked Changes: operation failed for ${this.data.records[id]?.sourcePath ?? id}`, error);
          new import_obsidian3.Notice(`Tracked Changes: ${error instanceof Error ? error.message : String(error)}`, 8e3);
        }
      )
    );
    return result;
  }
  async flushPending(id, force) {
    await this.enqueue(id, () => this.commitPending(id, force));
    await this.queues.get(id);
  }
  async flushAllPending(force) {
    for (const record of Object.values(this.data.records)) await this.flushPending(record.id, force);
    await this.savePluginData();
  }
  async updateGrouping(key, value) {
    if (!Number.isFinite(value) || value === this.data[key]) return;
    await this.flushAllPending(true);
    this.data[key] = Math.round(value);
    await this.savePluginData();
  }
  async updateCrossNoteMinCharacters(value) {
    if (!Number.isFinite(value) || !Number.isInteger(value) || value < 20) {
      new import_obsidian3.Notice("Tracked Changes: cross-note match length must be a whole number of 20 or greater.");
      return;
    }
    this.data.crossNoteMinCharacters = value;
    await this.savePluginData();
    new import_obsidian3.Notice(`Tracked Changes: cross-note match length set to ${value} characters.`);
  }
  async updateHighlightColor(key, value) {
    this.data[key] = validColor(value, DEFAULT_DATA[key]);
    this.applyHighlightColors();
    await this.savePluginData();
  }
  applyHighlightColors() {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_TRACKED_CHANGES)) {
      if (leaf.view instanceof TrackedChangesHistoryView) this.applyHighlightColorsTo(leaf.view.contentEl);
    }
  }
  applyHighlightColorsTo(element) {
    element.style.setProperty("--tracked-changes-insertion-color", `${this.data.insertionColor}55`);
    element.style.setProperty("--tracked-changes-deletion-color", `${this.data.deletionColor}55`);
    element.style.setProperty("--tracked-changes-paste-color", `${this.data.crossNotePasteColor}66`);
  }
  removeHighlightColors() {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_TRACKED_CHANGES)) {
      if (!(leaf.view instanceof TrackedChangesHistoryView)) continue;
      const style = leaf.view.contentEl.style;
      style.removeProperty("--tracked-changes-insertion-color");
      style.removeProperty("--tracked-changes-deletion-color");
      style.removeProperty("--tracked-changes-paste-color");
    }
  }
  /* ------------------------- enrollment & paths ------------------------- */
  getMarkdownFile(path) {
    const file = this.app.vault.getAbstractFileByPath(path);
    return file instanceof import_obsidian3.TFile && file.extension.toLowerCase() === "md" ? file : null;
  }
  fileExists(path) {
    return this.app.vault.getAbstractFileByPath(path) instanceof import_obsidian3.TFile;
  }
  isLogPath(path) {
    if (!path) return false;
    if (this.transientLogPaths.has(path)) return true;
    if (isPathInside(path, this.data.logFolder)) return true;
    if (this.data.legacyLogFolders.some((folder) => isPathInside(path, folder))) return true;
    return Object.values(this.data.records).some((record) => record.logPath === path);
  }
  isEnrolledPath(path) {
    return this.pathIndex.has(path);
  }
  getRecord(id) {
    return this.data.records[id];
  }
  getAllRecords() {
    return Object.values(this.data.records).sort((a, b) => {
      if (a.enrolled !== b.enrolled) return a.enrolled ? -1 : 1;
      return a.sourcePath.localeCompare(b.sourcePath);
    });
  }
  getRuntime(id) {
    return this.runtimes.get(id);
  }
  shouldAutoTrack(path) {
    if (!path.toLowerCase().endsWith(".md") || this.isLogPath(path)) return false;
    return resolveAutoEnrollment(path, this.data.selectedFolders, this.data.excludedFolders, this.data.excludedNotes);
  }
  getFolderSelectionState(folder) {
    const files = this.app.vault.getMarkdownFiles().filter((file) => isPathInside(file.path, folder.path) && !this.isLogPath(file.path));
    if (files.length === 0) return this.data.selectedFolders.includes(folder.path) ? "checked" : "empty";
    const tracked = files.filter((file) => this.pathIndex.has(file.path)).length;
    if (tracked === files.length) return "checked";
    if (tracked > 0) return "partial";
    const hasSelectedDescendant = this.data.selectedFolders.some(
      (path) => path !== folder.path && isPathInside(path, folder.path)
    );
    return hasSelectedDescendant ? "partial" : "empty";
  }
  async enrollFile(file) {
    if (file.extension.toLowerCase() !== "md" || this.isLogPath(file.path)) return null;
    const currentId = this.pathIndex.get(file.path);
    if (currentId) return this.data.records[currentId];
    const existing = Object.values(this.data.records).find(
      (record2) => record2.sourcePath === file.path && !record2.deleted && !this.isLogPath(record2.sourcePath)
    );
    if (existing) {
      existing.enrolled = true;
      this.pathIndex.set(file.path, existing.id);
      if (!this.runtimes.has(existing.id)) await this.loadRuntime(existing, false);
      const content2 = await this.app.vault.read(file);
      const runtime = this.runtimes.get(existing.id);
      if (runtime && runtime.currentContent !== content2) this.captureContent(existing.id, content2, new Date(file.stat.mtime).toISOString());
      await this.savePluginData();
      return existing;
    }
    const content = await this.app.vault.read(file);
    const id = uniqueId();
    const timestamp = nowIso();
    const record = {
      id,
      sourcePath: file.path,
      logPath: this.makeLogPath(file.path, id),
      baseline: content,
      baselineAt: timestamp,
      createdAt: timestamp,
      enrolled: true,
      deleted: false,
      customLogName: false
    };
    this.data.records[id] = record;
    this.runtimes.set(id, {
      committedContent: content,
      currentContent: content,
      entries: [],
      latestEditAt: null,
      editSequence: 0,
      error: null,
      debounceTimer: null,
      maxTimer: null,
      pendingPaste: null
    });
    this.pathIndex.set(file.path, id);
    try {
      await this.createLog(record);
    } catch (error) {
      delete this.data.records[id];
      this.pathIndex.delete(file.path);
      this.runtimes.delete(id);
      throw error;
    }
    await this.savePluginData();
    return record;
  }
  makeLogPath(sourcePath, id) {
    const safe = safeLogBase(sourcePath);
    let candidate = (0, import_obsidian3.normalizePath)(`${this.data.logFolder}/${safe}--${id.slice(0, 8)}.md`);
    if (this.app.vault.getAbstractFileByPath(candidate) || Object.values(this.data.records).some((record) => record.logPath === candidate)) {
      candidate = (0, import_obsidian3.normalizePath)(`${this.data.logFolder}/${safe}--${id}.md`);
    }
    return candidate;
  }
  defaultLogPath(record) {
    const parent = parentPath(record.logPath) || this.data.logFolder;
    const base = safeLogBase(record.sourcePath);
    const candidates = [
      `${base}--${record.id.slice(0, 8)}.md`,
      `${base}--${record.id}.md`,
      ...Array.from({ length: 99 }, (_, index) => `${base}--${record.id.slice(0, 8)}-${index + 2}.md`)
    ];
    for (const name of candidates) {
      const path = (0, import_obsidian3.normalizePath)(`${parent}/${name}`);
      const existing = this.app.vault.getAbstractFileByPath(path);
      if (path === record.logPath || !existing) return path;
    }
    throw new Error(`No safe filename is available for ${record.sourcePath}`);
  }
  async renameLogForSource(record, announce = true) {
    if (record.customLogName) return;
    const log = this.app.vault.getAbstractFileByPath(record.logPath);
    if (!(log instanceof import_obsidian3.TFile)) return;
    let target;
    try {
      target = this.defaultLogPath(record);
      if (target === record.logPath) {
        await this.updateLogTitle(record);
        return;
      }
      const oldPath = record.logPath;
      this.expectedLogRenames.set(oldPath, target);
      await this.app.vault.rename(log, target);
      record.logPath = target;
      this.expectedLogRenames.delete(oldPath);
      await this.updateLogTitle(record);
      await this.savePluginData();
      if (announce) new import_obsidian3.Notice(`Tracked Changes: log renamed to ${fileName(target)}`);
    } catch (error) {
      this.expectedLogRenames.delete(record.logPath);
      console.error("Tracked Changes: log rename failed", error);
      if (announce) new import_obsidian3.Notice(`Tracked Changes: could not rename the log for ${record.sourcePath}.`, 8e3);
    }
  }
  async updateLogTitle(record) {
    const log = this.app.vault.getAbstractFileByPath(record.logPath);
    if (!(log instanceof import_obsidian3.TFile)) return;
    const content = await this.app.vault.read(log);
    const title = `# Tracked changes: ${record.sourcePath.replace(/\.md$/i, "")}`;
    if (content.startsWith(`${title}
`)) return;
    const updated = content.replace(/^# Tracked changes:.*$/m, title);
    if (updated !== content) await this.app.vault.modify(log, updated);
  }
  async createLog(record) {
    await this.ensureFolder(parentPath(record.logPath));
    const existing = this.app.vault.getAbstractFileByPath(record.logPath);
    if (existing instanceof import_obsidian3.TFile) return;
    if (existing) throw new Error(`A folder occupies the log path ${record.logPath}`);
    await this.app.vault.create(record.logPath, logHeader(record));
  }
  async ensureFolder(path) {
    if (!path || path === "/") return;
    let current = "";
    for (const part of (0, import_obsidian3.normalizePath)(path).split("/")) {
      current = current ? `${current}/${part}` : part;
      const existing = this.app.vault.getAbstractFileByPath(current);
      if (existing instanceof import_obsidian3.TFile) throw new Error(`A file occupies folder path ${current}`);
      if (!existing) {
        try {
          await this.app.vault.createFolder(current);
        } catch (error) {
          if (!this.app.vault.getAbstractFileByPath(current)) throw error;
        }
      }
    }
  }
  async trackNote(path) {
    const file = this.getMarkdownFile(path);
    if (!file || this.isLogPath(path)) {
      new import_obsidian3.Notice("Tracked Changes: choose a Markdown note outside the change-log folders.");
      return;
    }
    this.data.excludedNotes = this.data.excludedNotes.filter((item) => item !== path);
    const record = await this.enrollFile(file);
    await this.savePluginData();
    if (record) new import_obsidian3.Notice(`Tracked Changes: now tracking ${path}`);
  }
  async untrackNote(path) {
    const id = this.pathIndex.get(path);
    if (!id) {
      new import_obsidian3.Notice("Tracked Changes: this note is not currently tracked.");
      return;
    }
    await this.flushPending(id, true);
    const record = this.data.records[id];
    record.enrolled = false;
    this.pathIndex.delete(path);
    if (!this.data.excludedNotes.includes(path)) this.data.excludedNotes.push(path);
    await this.savePluginData();
    new import_obsidian3.Notice(`Tracked Changes: stopped tracking ${path}. Its log is preserved.`);
  }
  async trackActiveNote() {
    const file = this.app.workspace.getActiveFile();
    if (!file) new import_obsidian3.Notice("Tracked Changes: no active Markdown note.");
    else await this.trackNote(file.path);
  }
  async untrackActiveNote() {
    const file = this.app.workspace.getActiveFile();
    if (!file) new import_obsidian3.Notice("Tracked Changes: no active Markdown note.");
    else await this.untrackNote(file.path);
  }
  async trackFolder(path) {
    const folder = this.app.vault.getAbstractFileByPath(path);
    if (!(folder instanceof import_obsidian3.TFolder) || this.isLogPath(path)) {
      new import_obsidian3.Notice("Tracked Changes: choose a folder outside the change-log folders.");
      return;
    }
    this.data.selectedFolders = this.data.selectedFolders.filter((item) => !isPathInside(item, path));
    this.data.selectedFolders.push(path);
    this.data.excludedFolders = this.data.excludedFolders.filter((item) => !isPathInside(item, path));
    this.data.excludedNotes = this.data.excludedNotes.filter((item) => !isPathInside(item, path));
    await this.savePluginData();
    const files = this.app.vault.getMarkdownFiles().filter((file) => isPathInside(file.path, path) && !this.isLogPath(file.path));
    for (const file of files) await this.enrollFile(file);
    await this.savePluginData();
    new import_obsidian3.Notice(`Tracked Changes: folder ${path} selected (${files.length} notes).`);
  }
  async untrackFolder(path) {
    const records = Object.values(this.data.records).filter(
      (record) => record.enrolled && !record.deleted && isPathInside(record.sourcePath, path)
    );
    for (const record of records) {
      await this.flushPending(record.id, true);
      record.enrolled = false;
      this.pathIndex.delete(record.sourcePath);
    }
    this.data.selectedFolders = this.data.selectedFolders.filter((item) => !isPathInside(item, path));
    if (!this.data.excludedFolders.includes(path)) this.data.excludedFolders.push(path);
    this.data.excludedNotes = this.data.excludedNotes.filter((item) => !isPathInside(item, path));
    await this.savePluginData();
    new import_obsidian3.Notice(`Tracked Changes: folder ${path} deselected. Existing logs are preserved.`);
  }
  async onFileCreated(file) {
    if (file.extension.toLowerCase() !== "md" || this.isLogPath(file.path)) return;
    if (!this.pathIndex.has(file.path) && this.shouldAutoTrack(file.path)) await this.enrollFile(file);
  }
  async onPathDeleted(file) {
    if (file instanceof import_obsidian3.TFile) {
      const logRecord = Object.values(this.data.records).find((record) => record.logPath === file.path);
      if (logRecord) {
        const runtime = this.runtimes.get(logRecord.id);
        if (runtime) runtime.error = `Log file was deleted: ${file.path}. Reload the plugin to rebase an active note.`;
        return;
      }
      const id = this.pathIndex.get(file.path);
      if (id) {
        this.pathIndex.delete(file.path);
        const record = this.data.records[id];
        await this.flushPending(id, true);
        record.enrolled = false;
        record.deleted = true;
        await this.savePluginData();
        this.settingsTab?.refreshFromPlugin();
      }
      return;
    }
    if (file instanceof import_obsidian3.TFolder) {
      const records = Object.values(this.data.records).filter(
        (record) => record.enrolled && !record.deleted && isPathInside(record.sourcePath, file.path)
      );
      for (const record of records) {
        this.pathIndex.delete(record.sourcePath);
        await this.flushPending(record.id, true);
        record.enrolled = false;
        record.deleted = true;
      }
      this.data.selectedFolders = this.data.selectedFolders.filter((path) => !isPathInside(path, file.path));
      await this.savePluginData();
      this.settingsTab?.refreshFromPlugin();
    }
  }
  async onPathRenamed(file, oldPath) {
    if (file instanceof import_obsidian3.TFile) {
      const logRecord = Object.values(this.data.records).find((record) => record.logPath === oldPath);
      if (logRecord) {
        const expected = this.expectedLogRenames.get(oldPath) === file.path;
        this.expectedLogRenames.delete(oldPath);
        if (!expected) {
          const base = safeLogBase(logRecord.sourcePath);
          const shortId = logRecord.id.slice(0, 8);
          const name = fileName(file.path);
          const conventional = name === `${base}--${shortId}.md` || name === `${base}--${logRecord.id}.md` || name.startsWith(`${base}--${shortId}-`) && name.endsWith(".md");
          logRecord.customLogName = !conventional;
        }
        logRecord.logPath = file.path;
        await this.savePluginData();
        this.settingsTab?.refreshFromPlugin();
        return;
      }
      const id = this.pathIndex.get(oldPath);
      if (id) {
        const record = this.data.records[id];
        this.pathIndex.delete(oldPath);
        record.sourcePath = file.path;
        if (this.isLogPath(file.path) || file.extension.toLowerCase() !== "md") {
          await this.flushPending(id, true);
          record.enrolled = false;
          new import_obsidian3.Notice("Tracked Changes: the source became a non-Markdown file or moved into a protected log folder, so tracking stopped for it.", 8e3);
        } else {
          this.pathIndex.set(file.path, id);
        }
      }
      this.data.excludedNotes = this.data.excludedNotes.map((path) => path === oldPath ? file.path : path);
      await this.savePluginData();
      if (id && file.extension.toLowerCase() === "md" && !this.isLogPath(file.path)) {
        await this.renameLogForSource(this.data.records[id]);
      }
      if (!id && file.extension.toLowerCase() === "md" && this.shouldAutoTrack(file.path)) await this.enrollFile(file);
      this.settingsTab?.refreshFromPlugin();
      return;
    }
    if (file instanceof import_obsidian3.TFolder) {
      if (isPathInside(this.data.logFolder, oldPath)) {
        const oldRoot = this.data.logFolder;
        this.data.logFolder = replacePathPrefix(this.data.logFolder, oldPath, file.path);
        if (!this.data.legacyLogFolders.includes(oldRoot)) this.data.legacyLogFolders.push(oldRoot);
      }
      for (const record of Object.values(this.data.records)) {
        if (isPathInside(record.logPath, oldPath)) record.logPath = replacePathPrefix(record.logPath, oldPath, file.path);
        if (isPathInside(record.sourcePath, oldPath)) {
          this.pathIndex.delete(record.sourcePath);
          record.sourcePath = replacePathPrefix(record.sourcePath, oldPath, file.path);
        }
      }
      this.data.selectedFolders = this.data.selectedFolders.map((path) => replacePathPrefix(path, oldPath, file.path));
      this.data.excludedFolders = this.data.excludedFolders.map((path) => replacePathPrefix(path, oldPath, file.path));
      this.data.excludedNotes = this.data.excludedNotes.map((path) => replacePathPrefix(path, oldPath, file.path));
      this.rebuildPathIndex();
      for (const record of Object.values(this.data.records)) {
        if (record.enrolled && this.isLogPath(record.sourcePath)) {
          await this.flushPending(record.id, true);
          record.enrolled = false;
          this.pathIndex.delete(record.sourcePath);
        }
      }
      await this.savePluginData();
      for (const markdown of this.app.vault.getMarkdownFiles()) {
        if (isPathInside(markdown.path, file.path) && !this.pathIndex.has(markdown.path) && this.shouldAutoTrack(markdown.path)) {
          await this.enrollFile(markdown);
        }
      }
      this.settingsTab?.refreshFromPlugin();
    }
  }
  rebuildPathIndex() {
    this.pathIndex.clear();
    for (const record of Object.values(this.data.records)) {
      if (record.enrolled && !record.deleted && !this.isLogPath(record.sourcePath)) this.pathIndex.set(record.sourcePath, record.id);
    }
  }
  async changeLogFolder(rawPath) {
    let next;
    try {
      const raw = rawPath.trim().replace(/\\/g, "/");
      if (!raw || raw === "/" || raw.startsWith("/") || raw.split("/").some((part) => part === ".." || part === ".")) {
        throw new Error("Enter a safe, vault-relative folder path.");
      }
      next = (0, import_obsidian3.normalizePath)(raw);
      if (!next || next === "/" || next.includes("\0")) throw new Error("Invalid log folder.");
    } catch (error) {
      new import_obsidian3.Notice(`Tracked Changes: ${error instanceof Error ? error.message : String(error)}`);
      return;
    }
    const previous = this.data.logFolder;
    if (next === previous) return;
    await this.flushAllPending(true);
    const copies = [];
    try {
      for (const record of Object.values(this.data.records)) {
        const oldPath = record.logPath;
        const existing = this.app.vault.getAbstractFileByPath(oldPath);
        const oldFile = existing instanceof import_obsidian3.TFile ? existing : null;
        const newPath = (0, import_obsidian3.normalizePath)(`${next}/${fileName(oldPath)}`);
        copies.push({ record, oldFile, oldPath, newPath });
        this.transientLogPaths.add(newPath);
        if (!oldFile) continue;
        const target = this.app.vault.getAbstractFileByPath(newPath);
        if (target instanceof import_obsidian3.TFolder) throw new Error(`A folder occupies ${newPath}`);
        if (target instanceof import_obsidian3.TFile) {
          const [oldContent, targetContent] = await Promise.all([this.app.vault.read(oldFile), this.app.vault.read(target)]);
          if (oldContent !== targetContent) throw new Error(`A different file already exists at ${newPath}`);
        }
      }
      await this.ensureFolder(next);
      for (const copy of copies) {
        if (copy.oldFile && !this.app.vault.getAbstractFileByPath(copy.newPath)) {
          await this.app.vault.create(copy.newPath, await this.app.vault.read(copy.oldFile));
        }
      }
      for (const copy of copies) {
        if (!this.app.vault.getAbstractFileByPath(copy.newPath)) throw new Error(`Copied log is missing: ${copy.newPath}`);
      }
      for (const copy of copies) copy.record.logPath = copy.newPath;
      this.data.logFolder = next;
      if (!this.data.legacyLogFolders.includes(previous)) this.data.legacyLogFolders.push(previous);
      await this.savePluginData();
      this.transientLogPaths.clear();
      for (const copy of copies) {
        try {
          if (copy.oldFile && copy.oldFile.path !== copy.record.logPath && this.app.vault.getAbstractFileByPath(copy.oldFile.path)) {
            await this.app.fileManager.trashFile(copy.oldFile);
          }
        } catch (cleanupError) {
          console.error(`Tracked Changes: could not remove old log copy ${copy.oldFile?.path}`, cleanupError);
        }
      }
      new import_obsidian3.Notice(`Tracked Changes: logs migrated to ${next}.`);
    } catch (error) {
      this.transientLogPaths.clear();
      for (const copy of copies) copy.record.logPath = copy.oldPath;
      this.data.logFolder = previous;
      console.error("Tracked Changes: log-folder migration failed", error);
      new import_obsidian3.Notice(`Tracked Changes: migration failed; associations were restored. ${error instanceof Error ? error.message : String(error)}`, 1e4);
    }
  }
  /* -------------------------- confirmed deletion -------------------------- */
  confirmDeleteHistory(id, onDeleted) {
    const record = this.data.records[id];
    if (record) new DeleteHistoryModal(this, record, onDeleted).open();
  }
  async deleteHistory(id) {
    const record = this.data.records[id];
    if (!record) return;
    record.enrolled = false;
    this.pathIndex.delete(record.sourcePath);
    if (!this.data.excludedNotes.includes(record.sourcePath)) this.data.excludedNotes.push(record.sourcePath);
    const runtime = this.runtimes.get(id);
    if (runtime) {
      this.clearTimers(runtime);
      runtime.pendingPaste = null;
    }
    await this.queues.get(id);
    delete this.data.pending[id];
    try {
      const log = this.app.vault.getAbstractFileByPath(record.logPath);
      if (log instanceof import_obsidian3.TFile) await this.app.fileManager.trashFile(log);
    } catch (error) {
      await this.savePluginData();
      new import_obsidian3.Notice(`Tracked Changes: could not delete ${record.logPath}. The history record was retained so you can retry.`, 8e3);
      console.error("Tracked Changes: history deletion failed", error);
      return;
    }
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_TRACKED_CHANGES)) {
      if (leaf.view instanceof TrackedChangesHistoryView && leaf.view.recordId === id) leaf.detach();
    }
    delete this.data.records[id];
    delete this.data.pending[id];
    this.runtimes.delete(id);
    this.queues.delete(id);
    if (this.recentCopy?.sourceRecordId === id) this.recentCopy = null;
    await this.savePluginData();
    new import_obsidian3.Notice(`Tracked Changes: deleted history for ${record.sourcePath}. The source note was not changed.`);
  }
  /* ------------------------------ viewer ------------------------------ */
  async prepareHistory(id) {
    const record = this.data.records[id];
    if (!record) throw new Error("This history record no longer exists.");
    await this.flushPending(id, true);
    await this.loadRuntime(record, false);
  }
  async openHistory(id) {
    const record = this.data.records[id];
    if (!record) return;
    const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE_TRACKED_CHANGES).find(
      (leaf2) => leaf2.view instanceof TrackedChangesHistoryView && leaf2.view.recordId === id
    );
    if (existing) {
      await this.app.workspace.revealLeaf(existing);
      await existing.view.refresh();
      return;
    }
    const leaf = this.app.workspace.getLeaf("tab");
    await leaf.setViewState({ type: VIEW_TYPE_TRACKED_CHANGES, active: true, state: { recordId: id } });
    await this.app.workspace.revealLeaf(leaf);
  }
  async openFilePath(path) {
    const file = this.app.vault.getAbstractFileByPath(path);
    if (!(file instanceof import_obsidian3.TFile)) {
      new import_obsidian3.Notice(`Tracked Changes: file not found: ${path}`);
      return;
    }
    await this.app.workspace.getLeaf(false).openFile(file);
  }
  async openActiveHistory() {
    const file = this.app.workspace.getActiveFile();
    if (!file) {
      new import_obsidian3.Notice("Tracked Changes: no active note.");
      return;
    }
    await this.openActiveOrRecord(file);
  }
  async openActiveOrRecord(file) {
    const id = this.pathIndex.get(file.path) ?? Object.values(this.data.records).find((record) => record.sourcePath === file.path)?.id;
    if (!id) {
      new import_obsidian3.Notice("Tracked Changes: this note has no change history.");
      return;
    }
    await this.openHistory(id);
  }
  async openActiveOrChooseHistory() {
    const file = this.app.workspace.getActiveFile();
    const id = file ? this.pathIndex.get(file.path) ?? Object.values(this.data.records).find((record) => record.sourcePath === file.path)?.id : void 0;
    if (id) await this.openHistory(id);
    else this.openHistoryPicker();
  }
  openHistoryPicker() {
    const records = this.getAllRecords();
    if (records.length === 0) {
      new import_obsidian3.Notice("Tracked Changes: no change logs exist yet.");
      return;
    }
    new RecordSuggestModal(this, records, (record) => void this.openHistory(record.id)).open();
  }
};
var DeleteHistoryModal = class extends import_obsidian3.Modal {
  constructor(plugin, record, onDeleted) {
    super(plugin.app);
    this.plugin = plugin;
    this.record = record;
    this.onDeleted = onDeleted;
  }
  onOpen() {
    this.titleEl.setText("Delete tracked-change history?");
    this.contentEl.createEl("p", { text: `Permanently delete ${this.record.logPath}?` });
    this.contentEl.createEl("p", {
      text: `This removes the baseline and pending history state for ${this.record.sourcePath}, and moves the history note to trash using your Obsidian deletion preference. The source note itself will not be changed. This cannot be undone by the plugin.`
    });
    const buttons = this.contentEl.createDiv({ cls: "tracked-changes-confirm-buttons" });
    const cancel = buttons.createEl("button", { text: "Cancel" });
    const confirm = buttons.createEl("button", { text: "Delete permanently", cls: "tracked-changes-delete" });
    cancel.addEventListener("click", () => this.close());
    confirm.addEventListener("click", () => {
      cancel.disabled = true;
      confirm.disabled = true;
      void this.plugin.deleteHistory(this.record.id).then(() => {
        this.close();
        this.onDeleted();
      });
    });
  }
  onClose() {
    this.contentEl.empty();
  }
};
var RecordSuggestModal = class extends import_obsidian3.FuzzySuggestModal {
  constructor(plugin, records, onChoose) {
    super(plugin.app);
    this.plugin = plugin;
    this.records = records;
    this.onChoose = onChoose;
    this.setPlaceholder("Choose a tracked-change history\u2026");
  }
  getItems() {
    return this.records;
  }
  getItemText(record) {
    return `${record.sourcePath}${record.deleted ? " (deleted)" : ""}`;
  }
  onChooseItem(record) {
    this.onChoose(record);
  }
};
