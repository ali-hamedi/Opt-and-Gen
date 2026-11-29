---
tags: [math/linear-algebra]
---


# Principal Component Analysis


the whole idea is to project projects higher-dimensional data to a lower dimension
	**Not necessarily 2D.**



a shot in the dark:
	we take the points in 2dim : calc avg for 1 dim, then the other -> the avg of the data -> normalize it so the norm/avg is on the origin
		note: this don't change the relation of the data to each other (highest point is the highest, most left remain most left ,...)
	then we fit a line to the data (going through origin):
		critiera: the ordinary distance from points, OR another inutation is the distance of the project points to the line from the origin (MAXIMIZE THIS ==> minimize point to line distance)
		![[img23.png]]
		read line is the fitted line; a and c are inversly related;
		a dosen't change(point don't move) SO:
			if B ↓ then C ↑
			and if B ↑ then C ↓
		why this shit?
			it makes sense to reduce B; but it's eaiser to calc C
	rotate the line(that goes through origin) so 1DoF; and calc square root of distances from origin (C) and find the one with the maximum
	we call this line PC-1 or Principal Component 1
	example : pc1 has a slope of 0.25:
		meaning: for each 4 steps accross feature1 we go up/down 1 step in feature2; so samples are more distributed accross feature1 than along feature2 axis
	PC1 : linear comb of featuers/axis
	<p style="color:#FFBF00">when you do PCA with SVD the line (4steps right + 1step up; the line is 4.12 in the upper right dir); we scale the line to be length 1 ; so it's  4/4.12 to the right equalt 1/4.12 up</p>

the vecotr of 0.97 of feature1 and 0.242 of feature2 is the <span style="color:#FA2A55">Singular Vector" or "Eigen Vector of PC1"</span> and the proportions called <span style="color:#FA2A55">Loading Scores</span> and the avg of sum of squared of distances of projected points to fitted line to origin are <span style="color:#FA2A55">Eigen Value for PC1</span> and square root of that is the <span style="color:#FA2A55">Singular Value of PC1</span>
when we have a 2d graph(aka : 2features, 2dimensions) :
	PC2 is simply the prependicular line to pc1 without any furthur optimization


when getting both PC1 and PC2 vectors ; we rotate to get PC1 is horizontal :
	THEN WE GET EACH POINT on both pc1 line and pc2 line; then we draw back the point in the PC plane we have now
	![[img24.png]]

<div style="display:flex; gap:10px;">
<img src="assets/img25.png" width="68%">
<img src="assets/img26.png" width="32%">
</div>


then we go to 3d;
pc1 has 3 ingredients + SVD --> 0.62 feat1+ 0.15 feat2 + 0.77 feat3
pc2 is "NEXT BEST LINE (optimization required)" that goes through origin + is prependicular to pc1
pc3 is also "NEXT BEST LINE" that is BOTH prependicualr to both pc1 AND pc2


<div style="border: 2px solid; padding: 10px 14px; border-radius: 6px; margin: 10px 0;">
In theory there is one PC per feature (variable/dimension), but in practice the number of PCs is either the number of variables/features or the number of points/data, whichever is smaller.
</div>


Scree plot:

> Once you have all of the principal components figured out, you can use the eigenvalues (i.e. Square Sum(distance)) to determine the proportion of variation that each PC accounts for...


take most dominant X dimesnions; then we plot in PC-X plane; so now we have $X \le \text{"original dimesnion"}$ figure that shows how data is sensitive to each axis



Variance explained
29.00 ┤ ███████
      │ ███████
21.75 ┤ ███████  ███████  ███████  ███████
      │ ███████  ███████  ███████  ███████
14.50 ┤ ███████  ███████  ███████  ███████
      │ ███████  ███████  ███████  ███████
 7.25 ┤ ███████  ███████  ███████  ███████
      │ ███████  ███████  ███████  ███████
 0.00 └─────────────────────────────────────
          PC1      PC2      PC3      PC4

Approx.  29%       25%       24%       22%

**NOTE:** If the scree plot looked like this, where PC3 and PC4 account for a substantial amount of variation, then just using the first 2 PCs would not create a very accurate representation of the data.

